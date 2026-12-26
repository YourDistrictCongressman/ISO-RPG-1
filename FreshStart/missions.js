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
function signBoard(root,text,x,z,y,w,c='#304d50'){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=c;ctx.fillRect(0,0,512,96);ctx.strokeStyle='#ffeec6';ctx.lineWidth=5;ctx.strokeRect(6,6,500,84);
 ctx.font='bold 60px Arial';ctx.fillStyle='#ffeec6';ctx.textAlign='center';ctx.fillText(text,256,69,476);
 const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
 const m=new T.Mesh(new T.PlaneGeometry(w,w*96/512),new T.MeshBasicMaterial({map}));
 m.position.set(x,y,z);root.add(m);return m
}
function cabin(x,z,w,d,c,label,roof=0x763f32,scale=1){
 const g=site(x,z,w*scale,d*scale,2.82*scale);g.scale.setScalar(scale);
 const put=(a,b,y,l,k,h,col)=>prop(a,b,y,l,k,h,col,box,g);
 put(0,0,1.32,w,d,2.64,c);put(0,0,.19,w+.09,d+.08,.38,0x62584c);
 for(const s of [-1,1]){
  const slope=Math.atan(1.38/d);
  put(0,s*d*.25,3.035,w+.52,(d*.5+.23)/Math.cos(slope),.15,roof).rotation.x=s*slope;
  if(s===1)for(let j=0;j<7;j++)put(0,0,2.68+j*.1,w,d*(1-j/7),.1,c);
  for(const front of [-1,1]){
   put(s*w*.30,front*d*.5,1.48,w*.225,.08,1.12,ivory);
   put(s*w*.30,front*(d*.5+.04),1.48,w*.20,.055,.98,0x2a454e);
   put(s*w*.30,front*(d*.5+.08),1.48,.065,.045,.98,ivory);
   put(s*w*.5,front*d*.28,1.38,.09,.92,1.04,0x344249)
  }
 }
 put(0,d/2,1,.97,.14,2,0x483936);put(.31,d/2+.1,1,.088,.075,.085,0xe4ab49);
 put(-w*.22,-.4,3.42,.62,.65,1.3,0x764637);
 if(label)signBoard(g,label,0,d/2+.12,2.33,Math.min(w*.86,3));
 batchParts(g);return g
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
 return g
}
function openSupply(g,progress){
 g.userData.lid.rotation.x=-1.88*smooth(progress);
 g.userData.contents.visible=progress<1
}
function medicalSupplies(x,z,platform,label,yaw=0){
 const emergency=!!platform||!!label,g=fieldCase(x,z,!emergency,false,emergency?0x101216:undefined),hint=fieldZone(x,z+(platform?1.4:0),platform?1.48:.96,0x88ffcd);
 g.rotation.y=yaw;g.position.copy(groundV(x,z));hint.position.y+=g.position.y;
 if(platform)g.position.set(x,platform.h,z+.44);
 const job={g,low:!platform};
 let worker;
 function collect(){
  if(collect.collected)return;
  if(platform?.destroyed){g.position.y=0;job.low=true}
  if(worker&&(!alive(worker)||worker.fleeing||worker.toss)){
   worker.openCase=null;if(alive(worker))worker.carbine.visible=!worker.toss;
   worker=null;g.userData.lid.rotation.x=0
  }
  if(!worker){
   worker=team().filter(u=>!u.tank&&!u.climb&&!u.stationJob&&!u.toss&&!u.reload&&!u.fleeing&&!u.aid&&D(u.p,hint.position)<(emergency?1.48:1.4))
    .sort((a,b)=>D(a.p,g.position)-D(b.p,g.position))[0];
   if(!worker)return;
   job.start=null;job.t=0;worker.openCase=job;clearHandset(worker);
   if(job.low)g.rotation.y=Math.atan2(worker.p.x-x,worker.p.z-z)
  }
  if(job.start===null){
   const dock=!job.low?V(x,z+1.14):worker.p.clone().sub(g.position).setLength(.64).add(g.position);
   if(D(worker.p,dock)>.05&&clear(worker.p,dock)){
    job.dock=dock;return
   }
   job.dock=null;job.start=clock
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
 return collect
}
function fieldCache(x,z,label,display=false,yaw=0){
 if(display)return fieldCase(x,z,false,false,0x101216);
 return medicalSupplies(x,z,null,label,yaw)
}
function fieldSquad(x,z,roles=['commander','rifle','medic','engineer','scout','rifle']){
 return roles.map((role,i)=>fieldUnit(role,x+[0,-1.6,1.6,-3.2,3.2,0,-1.6,1.6][i],z+(i===2||i>=5?1.72:0)))
}
function workAtStation(u,dt){
  const j=u.stationJob,d=D(u.p,j.dock),moving=d>.035;
  if(moving)u.p.lerp(j.dock,Math.min(1,dt*3.75/d));
  u.moving=moving;u.cd-=dt;
  face(u,j.yaw??Math.sign(j.x)*Math.PI/2-.38,dt);
  u.step=(u.step+dt*1.7)%1;pose(u,null,moving,dt);
  u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=u.selected
 }
// One operator at the controls. A new move order releases them immediately.
function operatePanel(j,dt,engineer=false){
 if(j.done)return false;
 const crew=team(),eligible=u=>alive(u)&&!u.tank&&(!engineer||u.role==='engineer')&&!u.toss&&!u.reload&&!u.climb&&!u.fleeing&&!u.openCase&&D(u.p,j)<j.r;
 const contested=units.some(u=>u.enemy&&alive(u)&&D(u.p,j)<j.r+.7);
 for(const u of crew)if(u.skipJob===j&&(!u.path.length||D(u.p,j)>j.r))u.skipJob=null;
 const release=u=>{u.carbine.visible=true;u.stationJob=j.worker=null};
 if(j.worker&&(!eligible(j.worker)||contested||j.worker.path.length)){
  if(j.worker.path.length)j.worker.skipJob=j;
  release(j.worker)
 }
 if(contested)return false;
 if(!j.worker){
  const u=crew.filter(v=>eligible(v)&&!v.stationJob&&v.skipJob!==j&&clear(v.p,j.dock)).sort((a,b)=>D(a.p,j.dock)-D(b.p,j.dock))[0];
  if(!u)return false;
  takeControl(u);u.slot=u.focus=null;u.watch=false;u.path=[];u.stationJob=j;j.worker=u
 }
 if(D(j.worker.p,j.dock)>.04||!j.update(dt,4,u=>u===j.worker))return false;
 release(j.worker);return true
}
function panelPose(u,remember){
 const j=u.stationJob,k=smooth(j.elapsed*10)*(1-smooth((j.elapsed-.92)*12.5));
 u.model.position.y=0;u.carbine.visible=k<.05;
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),.22*k));
 reachLeft(u,remember,worldPos(j.grip),k,V(-.8,0,-1),'R')
}
function holdSite(x,z,r,label,repair=false){
 const circle=fieldZone(x,z,r);
 return {x,z,r,label,circle,elapsed:0,done:false,
  marker(){return [x,z,this.elapsed?label+' '+Math.floor(this.elapsed*100)+'%':label]},
  update(dt,seconds,filter=u=>!u.tank){
   if(this.done)return false;
   const here=team().filter(u=>filter(u)&&D(u.p,this)<r);
   if(!here.length||units.some(u=>u.enemy&&alive(u)&&D(u.p,this)<r+.7))return false;
   this.elapsed+=dt*(repair&&here.some(u=>u.role==='engineer')?1.5:1)/seconds;
   circle.material.opacity=.68+.3*Math.cos(clock*6);circle.material.transparent=true;
   if(this.elapsed<1)return false;
   this.done=true;circle.visible=false;sound(740,.08,.36);return true
  }}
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
function spillway(){
 const bank=site(0,0),streams=[];
 // Follow the same irregular shoreline from dry sand down to the deep current.
 dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
 for(const [depth,color] of [[5.32,'#e2bd82'],[4.23,'#bb945b'],[3.8,'#78ab96'],[3.26,'#438987'],[2.36,'#2b7280']]){
  dc.fillStyle=color;dc.beginPath();
  for(const s of [-1,1])for(let i=0;i<=304;i++){
   const x=s*(i*.25-38);
   const edge=depth===5.32?depth:depth+.19*Math.sin(x*.93+s*depth)+.11*Math.cos(x*2.7)+.057*Math.sin(11*x);
   dc.lineTo(x,s*edge)
  }
  dc.closePath();dc.fill()
 }
 dc.restore();
 for(const s of [-1,1]){
  for(let i=0;i<220;i++){
   const x=i*.34-37,z=s*(3.64+.14*Math.sin(x*1.7)+.07*Math.cos(x*4));
   prop(x,z,.018,.49,.29,.026,0x70a899,rock,bank).castShadow=false;
   if(i%3===0)prop(x,z+s*.62,.04,.2,.14,.085,0xb78757,rock,bank)
  }
 }
 batchParts(bank);
 for(let i=-3;i<=3;i++){
  const strip=site(0,i*.98);
  for(let j=0;j<80;j++){
   const k=j%10,x=j-40+.4*Math.sin(k*17+i),z=.41*Math.sin(k*4.3+i);
   prop(x,z,.014,.24+.19*(1+Math.sin(k*3.4+i)),.04,.012,(k+i)%5?0x61abab:0xc6e7ce,box,strip).castShadow=false
  }
  batchParts(strip);streams.push(strip)
 }
 return ()=>{
  for(const [i,g] of streams.entries()){
   g.position.x=(clock*(2.9-.51*Math.abs(i-3))+i*3)%10-5;
   g.position.z=(i-3)*.98+.11*Math.sin(clock*2+i)
  }
 }
}
function locksMission(){
 const spray=[];
 let controls,exit,cache,flow,span,gate,escort,opened=0,passed=false,stranded=false;
 return {title:'Twin Falls',brief:'Get our Behemoth to the north road exit intact. Restore either pump to lower the bridge. A second working pump will drain the spillway and strand the armored reserve.',ground:0x8a974a,edge:0x705341,
 clearEdge:(x,z)=>Math.abs(x)<7||Math.abs(z)<9||Math.abs(z-12)<6,
 build(){
  mainStreet([12],true);flow=spillway();
  const bank=site(0,0);
  gate={x:0,z:0,w:7.2,d:10.8,h:.1};blocks.push(gate);
  span=site(0,5.4);span.position.y=.039;span.rotation.x=1.2;
  prop(0,-5.4,-.053,7.16,10.8,.093,iron,box,span);
  for(let j=0;j<36;j++){
   const z=-.15-j*.3;
   prop(0,z,0,7.2,.295,.072,j%3?0x906c47:0x78553a,box,span);
   for(const s of [-1,1]){
    prop(s*3.37,z,.065,.28,.296,.055,j%4<2?0xf0b037:iron,box,span);
    prop(s*2.84,z,.044,.069,.069,.016,iron,pole,span)
   }
  }
  for(const s of [-1,1]){
   blocks.push({x:s*20.8,z:0,w:34.4,d:10.8,h:.48});
   prop(s*3.1,-5.4,-.17,.22,10.8,.32,iron,box,span);
   prop(s*3.75,5.4,.26,.68,.72,.72,iron,wheelDisk).rotation.z=Math.PI/2;
   for(const z of [-5.12,5.12]){
    for(let i=4.6;i<38;i+=2)prop(i*s,z,.19,1.96,.56,.48,0x918976,box,bank);
    prop(3.91*s,z,.76,.55,.63,1.52,iron);
    prop(3.91*s,z,1.53,.62,.69,.18,0xffb733)
   }
   const g=site(13*s,6.52,3,1.7,2.1);
   prop(0,.28,.045,3.53,2.4,.09,0x918976,box,g);
   for(const x of [-.88,.88]){
    prop(x,0,.92,1.33,1.33,1.84,teal,pole,g);
    for(const y of [.14,1.5,1.83])prop(x,0,y,1.43,1.43,.11,iron,pole,g);
    prop(x,.95,1.22,.64,.64,1.7,0x525d61,pole,g).rotation.x=Math.PI/2
   }
   prop(0,0,1.06,.59,.92,1.51,iron,box,g);
   for(const y of [1.19,1.36,1.53])prop(0,.473,y,.39,.05,.057,0xbec4af,box,g);
   prop(0,.49,.84,.37,.08,.37,0xbd4724,new T.TorusGeometry(.43,.094,5,14),g);
   prop(0,.49,.84,.36,.044,.041,0xbd4724,box,g);
   signBoard(g,s===1?'PUMP B':'PUMP A',0,1.02,2,2.53);
   cabin(s*16,-13,6,4,0xc28b59,'FILTER '+(s>0?'02':'01'));
   for(const z of [20,16,8])fieldProp('tree',s*20,z);
   fieldProp('tree',s*12,-21);
   fieldProp('rock',s*17,17);
   fieldProp('tree',s*20,-17);fieldProp('tree',s*15,-20);
   fieldProp('sand',s*8,7);fieldProp('sand',s*9,-11);fieldProp('fuel',s*12,-9);
   fieldProp('sand',s*13,15.5)
  }
  for(const s of [-1,1]){
   for(let i=0;i<84;i++){
    const x=s*(4+i*.24),z=3.58+.24*Math.sin(i*.72);
    for(const side of [-1,1]){
     const h=.48+.3*Math.cos(i*.9+side);
     prop(x,z*side,h*.46,.064,.067,h,0x797840,pole,bank).rotation.z=.28*Math.sin(i);
     if(i%3===1)prop(x+.045,z*side,h,.092,.094,.23,0x815235,pole,bank)
    }
   }
   for(let j=0;j<3;j++){
    prop(13*s+j*.32,4.42,.64,.29,.29,4.4,iron,pole,bank).rotation.x=1.55;
    prop(13*s+j*.32,2.23,.51,.29,.29,.53,iron,pole,bank);
    for(let k=0;k<7;k++){
     const m=prop(0,0,0,.14,.32,.055,k%3?0x94d1cb:0xc8efe1,rock);
     m.castShadow=false;spray.push({m,k,x:13*s+j*.32})
    }
   }
  }
  batchParts(bank,true);batchParts(span);cabin(7,-20.5,7,3.5,0xc2ad83,'TWIN FALLS');
  fieldProp('wreck',-8,-14);fieldProp('sedan',8,17);
  cache=fieldCache(-20,-8,'Service locker');
  controls=[holdSite(-13,9,2.15,'West pump',true),holdSite(13,9,2.15,'East pump',true)];
  // Maintenance yard to the west, overflow basin to the east.
  cabin(-15,-26,8,4,0x92795b,'CANAL SERVICE');
  fieldProp('suv',-9,-25,1);
  fieldProp('sand',-5,-22);fieldProp('sand',6,-26);
  fieldProp('fuel',8,-27);fieldProp('crate',-12,-22);
  fieldProp('sedan',-9,23,1);fieldProp('sand',6,20);
  for(const [x,z] of [[-25,-19],[25,-11],[-23,23],[23,19]]){
   const g=site(x,z,4,4,3);
   prop(0,0,1.46,4,4,2.92,0x93958d,pole,g);
   for(const y of [.24,2.22,2.92])prop(0,0,y,4.1,4.1,.12,iron,pole,g)
  }
  for(const [x,z] of [[-27,17],[-24,15],[-23,28],[13,27],[18,26],[22,29],[27,-18],[23,-22],[19,-25],[14,-29],[-23,-27],[-27,-24],[27,10]])fieldProp('tree',x,z);
  exit=holdSite(0,-31,1.55,'Tank exit');exit.circle.visible=false
 },
 deploy(){
  fieldSquad(0,29);escort=fieldUnit('tank',0,25.6);
  sentries([[-14,11],[14,10],[-5,-8],[9,-12,'gunner'],[11,-13,'rifle',[[7,-9],[-7,-10]]],[-10,-16],[11,-16],[-6,-24],[6,-28,'gunner'],[13,-24,'rifle',[[11,-25],[4,-20]]]])
 },
 tick(dt){
  if(!alive(escort)){fieldLoss('Behemoth destroyed');return}
  flow();cache();
  for(const {m,k,x} of spray){
   const running=controls[x<0?0:1].done;
   m.visible=running;if(!running)continue;
   const t=(clock*1.45+k/7)%1;
   m.position.set(x+t*(.32+.25*Math.sin(k*12+clock*6)),.115+.14*Math.max(0,1-t*5),2.23-t*1.45);
   m.scale.x=.14+.18*t;m.scale.y=.08*(1-t)
  }
  for(const c of controls)if(c.update(dt,3)){
   if(!opened){opened=clock;rangeView(V(0,1),19,.3);say('Bridge lowering. The other pump cuts off Blue armor.')}
   else say('Spillway clear. Blue armor is stranded.')
  }
  if(!opened)return;
  const t=clamp((clock-opened)/2.15,0,1);
  span.rotation.x=1.2*(1-smooth(t))+.019*Math.sin(Math.PI*smooth((t-.86)/.14));
  if(!gate.destroyed&&t>=1){
   gate.destroyed=true;sceneryVersion++;exit.circle.visible=true;
   raidFrom(-10,-19,[[-13,9],[3,7]])
  }
  if(!passed&&team().some(u=>u.p.z< -5.4)){
   passed=true;stranded=controls.every(c=>c.done);
   if(!stranded){raidFrom(16,-19,[[4,-12,'tank']]);say('Blue armor on the east road!')}
  }
 },
 afterMove(){
  if(gate.destroyed&&alive(ridge.hero)&&alive(escort)&&D(escort.p,exit)<=exit.r){
   exit.done=true;exit.circle.visible=false;escort.root.visible=escort.circle.visible=false;
   fieldWin('Canal secured')
  }
 },
 objectives(){
  return {main:[['Restore a pump',opened],opened&&['Cross the canal',passed],['Get the Behemoth to the north road exit',exit.done]],
   optional:[['Restore both pumps before crossing',passed?stranded:controls.every(c=>c.done),passed&&!stranded]]}
 },
 goal(){
  return !opened?'Hold either pump for 3 s to lower the bridge. Engineers work faster.':!gate.destroyed?'Lowering the bridge…':!passed&&controls.every(c=>c.done)?'Both pumps restored. Drive the Behemoth across the bridge.':!passed?'Cross the bridge. Restore both pumps before crossing to prevent an armor counterattack.':'Drive the Behemoth into the gold ring at the north end of the road.'
 },
 markers(){return [...controls.filter(c=>!c.done&&!passed),...(exit.circle.visible?[exit]:[])].map(c=>c.marker())}
 }
}

function yardDog(x,z){
 const dog=site(x,z),head=new T.Group(),tail=new T.Group(),legs=[];
 dog.name='Yard dog';
 const tan=0xb57842,gold=0xe2b375,dark=0x332b27,black=0x191919;
 animalForm(dog,[[-.43,.49,0,0],[-.38,.5,.109,.137],[-.28,.51,.143,.18],[-.13,.536,.121,.13],[.04,.524,.128,.155],[.185,.52,.157,.209],[.278,.547,.149,.201],[.36,.63,.122,.155],[.408,.72,.111,.136],[.446,.778,.084,.091],[.46,.8,0,0]],
  (i,h)=>h>(i===5?-.24:i>=7?.32:-.57)?(h>.4?black:dark):h<-.74&&i>=5?gold:tan);
 head.position.set(0,.783,.413);dog.add(head,tail);
 tail.position.set(0,.541,-.36);
 animalForm(tail,[[-.445,-.29,0,0],[-.39,-.285,.033,.049],[-.29,-.249,.051,.077],[-.19,-.158,.059,.08],[-.095,-.063,.051,.062],[.024,0,.056,.042]],(i,h)=>i<2?black:h<-.3?tan:dark);
 animalForm(head,[[-.121,0,0,0],[-.067,.014,.112,.127],[.01,.02,.123,.139],[.074,.011,.109,.117],[.11,-.015,.081,.071],[.178,-.033,.067,.048],[.235,-.045,.052,.036],[.251,-.045,0,0]],(i,h)=>i>=4?dark:h>.52?dark:h<-.66?gold:tan);
 const add=(x,z,y,w,d,h,c,g=ball)=>prop(x,z,y,w,d,h,c,g,head);
 add(0,.231,-.035,.094,.058,.058,black);
 add(0,.15,-.087,.126,.179,.05,black);
 add(0,.153,-.103,.111,.16,.047,0x56382c);
 const tongue=add(0,.216,-.112,.066,.082,.033,0xd47a71);tongue.rotation.x=.65;
 add(0,-.018,-.073,.265,.262,.04,0x983c24,pole).rotation.x=.57;
 add(0,.102,-.141,.041,.014,.048,0xe1b056);
 for(const s of [-1,1]){
  animalForm(head,[[.073,-.027,.065,.046,.068*s],[.138,-.025,.057,.032,.083*s],[.202,-.031,.039,.02,.107*s],[.278,-.046,0,0,.119*s]],(i,h)=>i<3&&h>.55?0x975c49:black,true,8);
  animalEye(head,s,.078,.031,.101,.79,.019,dark);
  for(const j of [-1,1]){
   const leg=new T.Group();dog.add(leg);legs.push(leg);leg.position.set(s*.097,.492,j*.25);
   const rear=j<0;
   animalForm(leg,[[.112,0,0,0],[.025,0,.067,.104],[-.102,.02,.064,.085],[-.189,rear?.061:-.025,.045,.05],[-.312,rear?-.052:-.006,.034,.039],[-.417,rear?-.073:.012,.026,.029],[-.463,rear?-.064:.026,.037,.038]],(i,h)=>i<3&&rear&&h<.6?dark:i>4?gold:tan,true,9);
   const foot=rear?-.042:.044;
   prop(0,foot,-.452,.091,.136,.075,tan,ball,leg);
   for(const toe of [-1,0,1])prop(.026*toe,foot+.047,-.466,.037,.059,.047,gold,ball,leg);
   batchParts(leg)
  }
 }
 batchParts(head);
 let age=0;
 function tick(dt){
  age+=dt;
  const t=age*.81;
  dog.position.x=x+1.38*Math.sin(t);dog.rotation.y=1.52*Math.tanh(4*Math.cos(t));
  head.rotation.x=.073*Math.sin(t*7);head.rotation.y=.24*Math.sin(t*2);
  tail.rotation.y=.62*Math.sin(9*age);
  legs.forEach((leg,i)=>leg.rotation.x=(i===0||i===3?1:-1)*Math.sin(8*age)*.32*Math.abs(Math.cos(t)))
 }
 tick.root=dog;return tick
}
function picket(x,z,w){
 const g=site(x,z,w,.19,.91);
 const rail=blocks.at(-1);rail.rail=true;rails.push(rail);
 for(let i=0;i<w/.32;i++)prop(-w*.5+i*.32,0,.53,.17,.12,1.06,ivory,box,g);
 for(const h of [.23,.79])prop(0,-.08,h,w,.11,.12,0xc69f66,box,g);
 batchParts(g);return g
}
// The Maple Street garage uses the same right-click interaction as the ranch gate.
function modelRailroad(x,z,lamps){
 const shell=site(x,z),layout=new T.Group(),roof=new T.Group(),door=new T.Group();
 shell.name='Maple Street garage';layout.name='Model railroad';shell.add(layout,roof,door);
 const part=(parent,a,b,y,w,d,h,c,geo=box)=>prop(a,b,y,w,d,h,c,geo,parent);
 const fixed=(...args)=>part(shell,...args),mini=(...args)=>part(layout,...args);
 const wood=0x96623b,slate=0x39424b,siding=0xb98b5e,black=0x24282a,gold=0xf5b43e;
 function solid(a,b,w,d,h){
  const block={x:x+a,z:z+b,w,d,h};blocks.push(block);return block
 }
 // A covered breezeway joins the two-storey house to the workshop around the utility court.
 const home=site(-9,2.5,9,6.9,6.1),wall=0xb98b5e,roofColor=0x39424b;
 home.scale.set(9/10.2,1,6.9/8);
 const put=(...p)=>part(home,...p);
 put(0,0,3.02,10.2,8,6.04,wall);
 put(0,0,.22,10.28,8.08,.44,0x847669);
 put(0,0,3,10.31,8.11,.17,ivory);
 put(0,0,6.04,10.48,8.3,.2,ivory);
 for(const s of [-1,1]){
  put(0,s*2.12,6.84,10.94,4.58,.19,roofColor).rotation.x=s*.35;
  for(const a of [-4.98,4.98])put(a,s*4,3,.21,.2,5.94,ivory);
  for(const y of [1.59,4.57])for(const a of [-3.39,0,3.39]){
   if(!a&&y<2&&s===1)continue;
   put(a,4*s,y,1.73,.14,1.83,ivory);
   const pane=put(a,4.09*s,y,1.52,.07,1.61,0x314558);
   pane.material=pane.material.clone();
   lamps.push({m:pane,x:-9+a,z:2.5+3.45*s});
   put(a,4.14*s,y,.07,.06,1.64,ivory);put(a,4.14*s,y,1.55,.06,.068,ivory);
   put(a,4.16*s,y-.94,1.93,.33,.11,ivory);
   for(const j of [-1,1])put(a+j*1.08,4.05*s,y,.33,.12,1.81,0x395651)
  }
  for(let j=0;j<14;j++)put(s*5.1,0,6.14+j*.105,.08,8-j*.55,.11,wall);
  for(const a of [-2.45,.25,2.48])put(s*5.12,a,4.5,.08,1.36,1.58,0x344249);
  put(s*1.8,5.48,1.36,.18,.18,2.72,ivory)
 }
 put(0,4.02,1.31,1.38,.19,2.52,ivory);put(0,4.14,1.28,1.16,.09,2.34,0x6e3424);
 put(0,4.21,1.81,.85,.06,.78,0x364652);put(.4,4.23,1,.11,.1,.11,gold);
 put(0,4.85,2.79,4.53,2.12,.18,roofColor).rotation.x=.18;
 put(0,4.86,.085,4.16,1.85,.17,0xa99f8a);
 put(3.52,-1.04,7.41,.91,.98,2.06,0x854737);put(3.52,-1.04,8.48,1.12,1.16,.18,slate);
 stripe(-9,9.58,1.6,3.62,0xb5a389);
 fixed(7,-3.25,3.16,6.44,2.95,.23,roofColor);
 fixed(7,-3.25,.04,6,2.88,.08,0xa99f8a);
 for(const front of [-2.03,-4.47]){
  fixed(7,front,2.87,6,.19,.34,ivory);
  for(const a of [4.15,9.85])fixed(a,front,1.42,.23,.23,2.84,ivory)
 }
 batchParts(home);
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
 const entry=V(x+3.36,z+3.87,1.42);
 fixed(3.36,3.78,1.42,.62,.14,.84,black);
 fixed(3.36,3.87,1.42,.52,.07,.73,gold);
 const button=fixed(3.36,3.96,1.42,.41,.41,.17,red,pole);button.rotation.x=Math.PI/2;
 button.material=new T.MeshStandardMaterial({color:0xe84621,emissive:0x991600});
 stripe(x,z+7,5.7,6.6,0xa29b88);
 // Pegboard, bench, drawers and moving cartons.
 solid(0,-4.58,6.9,.98,1.1);
 fixed(0,-4.6,.49,6.9,.88,.91,slate);fixed(0,-4.6,1,7,1,.12,wood);
 fixed(0,-5.05,1.98,5.4,.09,1.61,0x765032);
 for(let i=-4;i<=4;i++){
  const a=i*.54;
  fixed(a,-4.95,2,.058,.06,.62,0xc1c2b3);
  fixed(a,-4.95,1.76,.09,.085,.27,i%2?red:teal);
  if(i%3===0)fixed(a,-4.95,2.29,.32,.11,.13,slate);
  else if(i%3===1){
   for(const s of [-1,1])fixed(a+s*.061,-4.95,2.31,.049,.08,.15,0xb8b6aa).rotation.z=-s*.24
  }else fixed(a,-4.95,2.31,.048,.064,.14,black);
  fixed(a,-4.14,.62,.31,.06,.05,ivory)
 }
 for(const [a,b,y] of [[3.15,-1.9,.48],[3.13,-1,.48],[3.14,-1.86,1.31],[-2.81,-4.53,1.47]]){
  fixed(a,b,y,.89,.84,.82,0xc2935f);fixed(a,b,y,.14,.86,.835,0xe2b87e)
 }
 solid(3.15,-1.45,.91,1.8,1.7);
 for(let i=0;i<3;i++){
  const a=-3.55+i*.49;
  fixed(a,-2.18,1.2,.06,.06,2.25,wood,pole);
  fixed(a,-2.18,.32,i?.32:.48,.09,i?.48:.09,slate);
  if(!i)for(let j=-2;j<=2;j++)fixed(a+j*.105,-2.18,.2,.04,.05,.22,black)
 }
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
 let opened=false,lift=0,travel=0;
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
 return {penEntry:entry,eggFound:()=>opened,gateLabel:()=>'Right-click to open garage',
  gateAt(px,py){
   if(opened||!inTeamSight(team(),entry))return false;
   const [a,b]=at(entry);return Math.hypot(px-a,py-b)<Math.max(15,.56*height/zoom)
  },
  toggleGate(){
   if(opened)return;
   opened=true;button.material.color.setHex(0x75ff68);button.material.emissive.setHex(0x217622);
   report('rack',entry);say('All aboard! The Maple Street Limited.')
  },
  runGarage(dt){
   if(!opened)return;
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
 }
}
function porchMission(){
 const lamps=[],relays=[],lit=new Set(),bystanders=[];
 let runDog,aid,clinic,deadline,van,driver,departure;
 return {inField:(x,z)=>Math.abs(x+23.5)<4.3&&z>-3&&z<11.3,title:'Porch Lights',ground:0x70834d,edge:0x4b6346,
 brief:'The neighborhood clinic has lost power. Send your engineer to any two substations. Protect him while he works or the clinic stays dark. Hold the clinic until the ambulance gets through. The third substation powers the warning lamps on Blue’s approach.',
 build(){
  sun.color.setHex(0xffb087);sun.intensity=.5;
  scene.children.find(o=>o.isHemisphereLight).color.setHex(0xa0b6ee);
  mainStreet([14,-7]);
  const yards=site(0,0);
  for(const z of [14,-7])for(const s of [-1,1]){
   for(let j=0;j<7;j++)prop(3.94*s,z-2.1+j*.69,.039,1.27,.28,.01,ivory,box,yards);
   for(const a of [-1,1])prop(s*16,z+a*2.89,.047,25,.59,.08,0xc4b295,box,yards)
  }
  for(const x of [-23.5,-9,9,23.5]){
   for(const z of [21.6,2.5,-16.5]){
    if(z<0&&x===9||x===-9&&z===2.5)continue;
    if(x===-23.5&&z===2.5){
     Object.assign(this,modelRailroad(x,z,lamps));
     continue
    }
    const paint=x<0?z===2.5?0xc6a76e:0x659494:z<0?0xe1c697:0xaa6845;
    const home=cabin(x,z,6,4.6,paint,null,x===9?0x434950:0x664439,1.5);
    stripe(x,z+5,1.35,3.1,0xb5a389);
    const post=x+Math.sign(x)*1.6;
    prop(post,z+5.9,.48,.098,.098,.96,0x6b4933,box,yards);
    prop(post,z+5.9,1,.34,.52,.29,0x384457,box,yards);
    prop(post+.18,z+5.9,1.17,.04,.075,.3,red,box,yards);
    for(let i=0;i<7;i++)prop(x-4.28+i*.13,z+4.12,.87+.08*Math.sin(i),.13,.14,.13,i%2?0xffc553:0xf7ac8a,rock,yards);
    if(x===-9||z===2.5){
     prop(0,2.84,2.22,2.54,1.12,.1,ivory,box,home).rotation.x=.24;
     for(const dx of [-1.17,1.17])prop(dx,3.28,1.07,.09,.09,2.14,ivory,box,home)
    }
    for(const s of [-1,1])prop(x+s*3.84,z+4.12,.49,1.39,1.03,.91,0x35573f,ball);
    for(const dx of [-1.8,1.8]){
     const m=prop(dx,2.40,1.48,1.13,.05,.91,0x31465c,box,home);
     lamps.push({m,x,z})
    }
   }
  }
  for(const side of [-1,1]){
   for(const z of [-26,-16,-1,9,20,27]){
    const x=3.61*side;
    prop(x,z,1.54,.105,.105,3.08,iron,pole);
    prop(x-side*.45,z,3.1,1,.11,.11,iron);
    const m=prop(x-side*.79,z,3.02,.43,.42,.15,iron,box);
    lamps.push({m,x,z})
   }
   for(const [x,z] of [[6,8],[side<0?28.3:27,side<0?5:9],[26,-24],[16,-26],[16,23],[13,-3]])fieldProp('tree',x*side,z);
   fieldProp('sedan',side<0?-24:22,side<0?-10.75:-2.6);
   fieldProp('suv',side<0?-23.6:21,9.7);fieldProp('fuel',side<0?-27.5:25,side<0?-11:-2.7)
  }
  for(const [x,z,label] of [[-15.6,3,'Maple'],[17,3,'Oak'],[-15.6,-16,'Ash']]){
   const g=site(x-1.8,z,1.4,1.35,1.9);
   prop(0,0,.93,1.3,1.29,1.86,0x536253,box,g);
   for(let i=0;i<6;i++)prop(0,.657,.5+i*.117,1,.074,.048,iron,box,g);
   for(const dx of [-.4,0,.4])prop(dx,0,2,.19,.19,.43,ivory,pole,g);
   signBoard(g,'HIGH VOLTS',0,.66,1.48,1.24,'#902f25');
   const c=holdSite(x,z,1.66,label,true);
   c.work=V(x-.56,z);
   prop(.67,0,.87,.06,.61,.48,iron,box,g);
   prop(.73,0,.87,.09,.09,.12,0xbbad89,pole,g).rotation.z=Math.PI/2;
   c.light=prop(0,.68,1.05,.25,.08,.09,red,box,g);
   const tool=c.tool=new T.Group();g.add(tool);tool.position.set(.81,.87,0);tool.visible=false;
   c.grip=prop(0,0,.18,.047,.052,.29,0x939da5,box,tool);
   for(const side of [-1,1])prop(0,.061*side,.01,.062,.045,.12,0xcad4dc,box,tool);
   prop(0,0,.067,.062,.16,.045,0xcad4dc,box,tool);
   relays.push(c)
  }
  // Picket yard with a gate in line with the front walk.
  picket(9,17.65,11.4);
  for(const s of [-1,1]){
   picket(9+s*3.3,28.6,4.8);
   picket(9+s*5.7,23.125,10.95).rotation.y=Math.PI/2;
   const b=blocks.at(-1);[b.w,b.d]=[b.d,b.w]
  }
  batchParts(yards);
  const kennel=site(12.5,26.9);
  prop(0,0,.45,1.06,1,.9,0xa85937,box,kennel);
  prop(0,.51,.34,.54,.05,.66,0x352824,box,kennel);
  for(const s of [-1,1])prop(.31*s,0,1,.79,1.3,.1,ivory,box,kennel).rotation.z=-s*.46;
  signBoard(kennel,'BISCUIT',0,.55,.86,.82);
  runDog=yardDog(6.9,27.3);aid=fieldCache(16.8,19,'Good neighbor');
  cabin(9,-24.6,9,5,0xabb9b8,'CLINIC',0x3a454f);
  clinic=holdSite(6,-19,2.4,'Clinic');clinic.circle.visible=false;
  van=site(1.2,-38);van.name='Ambulance';civilianVehicle(van,'suv',4.96,0xfff7d6);
  van.rotation.y=-Math.PI/2;
  for(const s of [-1,1]){
   prop(-1.37,s*.929,1.48,1.69,.076,.79,ivory,box,van);
   prop(-1.37,s*.98,1.48,.6,.048,.16,red,box,van);
   prop(-1.37,s*.98,1.48,.16,.048,.6,red,box,van);
   prop(-.39,s*.967,.99,3.68,.05,.12,red,box,van)
  }
  driver=prop(-.51,0,2.07,.34,1.27,.19,red,box,van);
  driver.material=new T.MeshBasicMaterial({color:0xff3621});
  van.visible=false
 },
 clearEdge(x,z){return Math.abs(x)<7||Math.abs(z-14)<7||Math.abs(z+7)<7},
 deploy(){
  fieldSquad(-.58,24,['commander','engineer','medic','scout','rifle','gunner']);
  sentries([[-17,9],[16,8],[-16,-12],[13,-12,'rifle',[[13,-12],[2,-7],[-6,-9]]],[-4,-12,'gunner'],[10,-18],[-2,-20]])
 },
 repairAt(p){
  return relays.find(c=>!c.done&&(D(p,c)<=c.r||D(p,V(c.x-1.8,c.z))<1))
 },
 tick(dt){
  runDog(dt);aid();this.runGarage(dt);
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
     u.step=(u.step+move/1.88)%1
    }else face(u,Math.atan2(van.position.x-u.p.x,van.position.z-u.p.z)-.59,dt);
    pose(u,null,move>.001,dt)
   }
   const arrive=smooth((t-.95)/1.95),leave=smooth((t-3.65)/5);
   van.position.z=-33+14*arrive+54*leave;
   if(t>.58)focus.z=Math.min(27,van.position.z+1.4);camera();
   driver.material.color.setHex(Math.floor(t*6)%2?0xff3427:0xfff8ec);
   if(t>=8.65)fieldWin('Ambulance clear');
   return
  }
  for(const c of relays){
   if(c.done)continue;
   c.circle.visible=!!engineers.length;
   const worker=engineers.find(u=>D(u.p,c)<c.r&&!u.path.length&&!u.climb&&!u.fleeing&&!u.reload&&!u.forced&&!u.focus&&!u.toss&&!u.watch&&!u.slot);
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
   for(const l of lamps)if(Math.hypot(l.x-c.x,l.z-c.z)<15||lit.size===3)l.m.material=new T.MeshBasicMaterial({color:0xffdf89});
   if(lit.size===1){raidFrom(-3,-24,[[1,9],[-7,12]]);say('Blue patrol coming down Main!')}
   if(lit.size===2){clinic.circle.visible=true;say('Clinic online. Move north!')}
   if(lit.size===3)say('Warning lights on. Watch the red markers.')
  }
  if(lit.size<2)return;
  if(!deadline&&clinic.update(dt,2)){
   deadline=clock+22;clinic.circle.visible=true;
   raidFrom(-27,-7,[[4,-19],[2,-19],[0,-20,'gunner']]);
   raidFrom(23,-7,[[4,-19],[6,-20]]);
   speak(ridge.hero,'Both sides! Keep the lane open!',4)
  }
  if(!deadline)return;
  if(clock>=deadline-6){
   van.visible=true;van.position.z=-38+5*smooth((clock-deadline+6)/6);
   driver.material.color.setHex(Math.floor(clock*6)%2?0xff3427:0xfff8ec)
  }
  if(clock>=deadline&&team().some(u=>D(u.p,clinic)<3.5)&&!units.some(u=>u.enemy&&alive(u)&&D(u.p,clinic)<6)){
   this.cinematic=true;departure=clock;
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
   rangeView(V(1.2,-31.6,1),15,-.28,43)
  }
 },
 objectives(){
  return {main:[['Engineer • Power any two substations · '+Math.min(2,lit.size)+'/2',lit.size>=2],
   ...Array.from(lit,c=>[c.label+' online',true]),
   lit.size>=2&&['Secure the clinic',deadline],deadline&&['Protect the ambulance lane',departure]],
   optional:[['Power the third substation',lit.size===3,!team().some(u=>u.role==='engineer')||!!departure]]}
 },
 goal(){
  if(departure)return 'Ambulance clear';
  if(lit.size<2)return 'Send an engineer to any two substations ('+lit.size+'/2). Keep enemies clear for 2 s.';
  if(!deadline&&lit.size===3)return 'All lights on. Reach the clinic.';
  if(!deadline)return team().some(u=>u.role==='engineer')?'Reach the clinic. A third substation reveals patrols.':'Reach the clinic. Warning lamps offline.';
  return clock<deadline?'Defend the clinic for '+Math.ceil(deadline-clock)+' s.':'Return to the clinic and clear Blue within 6 m.'
 },
 markers(){
  const pins=relays.filter(c=>!c.done&&c.circle.visible).map(c=>units.some(u=>u.enemy&&alive(u)&&D(u.p,c)<c.r+.7)?[c.x,c.z,c.label+' • Clear enemies','#ff9970']:c.marker());
  if(lit.size>=2)pins.push([clinic.x,clinic.z,'Clinic']);
  if(lit.size===3&&deadline)for(const u of units)if(u.enemy&&alive(u)&&u.patrol)pins.push([u.p.x,u.p.z,'Patrol','#ff4848']);
  return pins
 }
 }
}

function harborMission(){
 const workers=[],batteries=[],waves=[],fleet=[],supplies=[];
 let rescued=false,aid,quay,arrival=0,launch=0,warning,next=0;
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
  fleet.push(g);return g
 }
 // A towed field piece. The carriage stays on its jacks when the magazine goes up.
 function battery(s,display=false){
  const x=s*54,z=-75,g=site(x,z,display?0:6.9,6.4,2.9),block=blocks.at(-1);
  const turret=new T.Group(),tube=new T.Group(),shields=[];
  g.add(turret);turret.position.y=1.59;turret.add(tube);tube.position.set(0,1.1,-.67);tube.rotation.x=.38;
  const paint=0x576455,trim=0x82876b,dark=0x292f30;
  const put=(p,x,y,z,w,h,d,c,geo=box)=>prop(x,z,y,w,d,h,c,geo,p);
  put(g,0,.91,0,2.96,.57,5.16,paint);
  put(g,0,1.26,0,3.23,.18,5.23,trim);
  put(g,0,1.46,0,2.83,.28,2.83,dark,pole);
  for(const a of [-1,1]){
   for(const b of [-1,1]){
    const beam=put(g,2.32*a,.89,2.11*b,.49,.48,2.83,paint);
    beam.rotation.y=a*b*.91;
    put(g,3*a,.89,2.64*b,.34,.32,1.46,iron).rotation.y=beam.rotation.y;
    put(g,3.37*a,.15,2.93*b,.96,.24,.96,dark,pole);
    put(g,3.37*a,.67,2.93*b,.24,.96,.24,0xb1b0a0,pole);
    put(g,3.37*a,1.04,2.93*b,.42,.75,.42,paint,pole);
    put(g,3.37*a,1.42,2.93*b,.44,.09,.44,0xd79236,pole)
   }
   for(const k of [-1,0,1]){
    put(g,1.48*a,.64,k*1.19,1.08,.52,1.08,0x202428,wheelDisk).rotation.z=Math.PI/2;
    put(g,1.77*a,.64,k*1.19,.6,.12,.6,trim,wheelDisk).rotation.z=Math.PI/2;
    put(g,1.85*a,.64,k*1.19,.28,.09,.28,iron,wheelDisk).rotation.z=Math.PI/2
   }
   const plate=new T.Group();turret.add(plate);shields.push(plate);
   plate.position.set(1.21*a,.78,0);
   put(plate,0,0,0,.28,1.44,2.98,trim).rotation.z=.18*a;
   put(plate,.18*a,-.19,.44,.23,.62,1.53,paint);
   for(let i=0;i<4;i++)put(plate,.31*a,-.14,i*.33-.06,.04,.35,.07,dark);
   put(turret,.54*a,1.15,-.82,.19,.78,.78,dark,pole).rotation.z=Math.PI/2;
   put(tube,.33*a,-.19,-1.55,.24,3.8,.24,iron,pole).rotation.x=Math.PI/2;
   batchParts(plate)
  }
  put(turret,0,.63,.12,2.22,1.26,2.62,paint);
  put(turret,0,1.38,.65,1.18,.23,1.18,dark,pole);
  put(turret,0,1.54,.65,1.08,.13,1.08,trim,pole);
  put(turret,-.94,2,.96,.046,1.87,.046,iron,pole);
  for(const [d,len,w,c] of [[2.7,6.5,.46,dark],[1.14,3.2,.77,paint],[2.65,.35,.84,trim],[3.2,.2,.55,trim],[5.77,1.06,.69,iron],[6.31,.036,.46,0x111212]]){
   put(tube,0,0,-d,w,len,w,c,pole).rotation.x=Math.PI/2
  }
  for(let j=0;j<3;j++)put(tube,0,0,-5.53-.23*j,.705,.28,.12,0x16191b);
  const label=signBoard(turret,s<0?'Б • 07':'Б • 12',0,1.44,.74,1.64,'#3c4639');
  batchParts(tube);batchParts(turret);batchParts(g);
  paintedMetal(g,new Map([[colors[paint],8],[colors[trim],8],[colors[dark],8]]));
  if(display)return g;
  const drums=[0,-2.3,2.3].map(a=>fieldProp('fuel',x+a,z+4.2));
  batteries.push({g,block,turret,tube,label,shields,drums,s,active:true,stage:0})
 }
 function cookoff(b){
  const {g,block,turret,tube,shields,s}=b,p=g.position;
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
   g.traverse(m=>{if(m.isMesh)m.material=colors[0x292f30]});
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
   turret.position.set(s*3*u,1.59+17*u*(1-u)-1.29*u,-2.8*u);
   turret.rotation.set(-.51*u,2.54*s*u,1.27*s*u);
   tube.rotation.x=.38-.29*u;
   for(const [i,plate] of shields.entries()){
    const a=i?1:-1;
    if(plate.parent===turret)g.attach(plate);
    plate.position.set(a*(1.21+4.3*u),2.37+11*u*(1-u)-2.12*u,1.8*u);
    plate.rotation.set(3*u,a*4*u,a*7.75*u)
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
 function container(x,z,c,stack=1){
  const g=site(x,z,6.1,2.55,2.56*stack);
  for(let i=0;i<stack;i++){
   const y=1.28+2.56*i,color=i===2?0x966333:i?0x48677a:c;
   // End frames start at ±2.925. Butt the roof against them to avoid z-fighting.
   prop(0,0,y,5.85,2.55,2.56,color,box,g);
   for(let j=-2.75;j<2.8;j+=.38)prop(j,0,y,.085,2.64,2.5,color,box,g);
   for(const a of [-1,1]){
    prop(a*3,0,y,.15,2.69,2.56,iron,box,g);
    for(const b of [-1,1])prop(3.09*a,.55*b,y,.07,.08,2.36,ivory,box,g)
   }
  }
  batchParts(g);return g
 }
 function loadingBay(x,z,color){
  // Leave the near end hollow, with doors folded back against the sides.
  const g=site(x,z,6.1,2.55,2.56);
  const part=(a,b,y,w,d,h,c)=>prop(a,b,y,w,d,h,c,box,g);
  part(-2.99,0,1.31,.12,2.55,2.22,color);
  part(0,0,.1,6.1,2.55,.2,0x654631);
  part(0,0,2.49,6.1,2.55,.14,color);
  for(const s of [-1,1]){
   part(0,s*1.22,1.31,5.86,.11,2.22,color);
   for(let j=-2.75;j<1.8;j+=.38)part(j,s*1.28,1.28,.09,.08,2.46,color);
   part(2.43,s*1.36,1.28,1.23,.1,2.39,color);
   for(const a of [1.96,2.83])part(a,s*1.44,1.28,.062,.06,2.28,ivory);
   part(3,s*1.21,1.28,.13,.14,2.52,iron);
   for(const a of [-2,-.75,.5]){
    part(a,s*.56,.99,1.18,1.07,1.58,0xb57e48);
    part(a,s*.56,1,1.2,.088,1.6,iron)
   }
  }
  batchParts(g);
  fieldProp('forklift',x+5.55,z,1);
  fieldProp('crate',x+6.4,z+2.38);
  fieldProp('crate',x+8.1,z+2.38)
 }
 function manifold(x,z,side,count){
  const g=site(x+side*5.37,z,1.74,count*1.16,1.05);
  prop(0,0,.11,1.74,count*1.16,.22,0x928878,box,g);
  for(let i=0;i<count;i++){
   const a=(i-(count-1)/2)*1.16,c=i===0?0xd09731:0x637e7a;
   prop(-side*.56,a,.84,1.97,.29,.29,c,pole,g).rotation.z=Math.PI/2;
   prop(side*.31,a,.56,.31,.31,.79,c,pole,g);
   prop(side*.31,a,.84,.34,.34,.34,c,ball,g);
   for(const dx of [-.48,-.15])prop(side*dx,a,.84,.08,.46,.46,iron,wheelDisk,g).rotation.z=Math.PI/2;
   prop(side*.31,a,1.06,.079,.079,.32,iron,pole,g);
   prop(side*.31,a,1.24,.48,.48,.078,0xac3323,wheelDisk,g)
  }
  batchParts(g)
 }
 function yards(){
  const rust=0x994426,ochre=0xb88335,blue=0x395c75;
  // East export lots. Keep the north-south patrol aisle clear at x=66.
  for(const z of [-37,-33,-29])container(60,z,teal,2);
  for(const z of [4,8,12,16])container(81,z,blue,z===16?1:3);
  for(const [x,z,h,c] of [[58,15,1,rust],[55,11,2,ochre],[59,-5,3,blue],[59,-9,2,teal],
   [55,-17,1,rust],[81,-8,1,teal],[78,-19,2,ochre],[82,-23,1,rust],[76,-36,3,blue],[76,-32,2,teal]])
   container(x,z,c,h);
  loadingBay(55.5,4,teal);loadingBay(73,-14,rust);
  // Quayside. Offset staging areas leave both gun approaches open.
  for(const [x,z,h,c] of [
   [-83,-65,1,ochre],[-72,-67,1,teal],[-64,-64,2,blue],[-37,-67,2,teal],[-28,-62,1,ochre],
   [-38,-50,1,rust],[-26,-48,2,blue],[-11,-47,1,teal],[-9,-62,2,rust],[-9,-66,2,blue],
   [9,-48,1,ochre],[11,-56,2,blue],[7,-65,1,rust],[25,-48,3,teal],[25,-52,2,teal],
   [35,-49,1,blue],[38,-64,2,rust],[26,-67,1,ochre],[58,-47,1,rust],[62,-57,2,teal],
   [72,-65,3,teal],[72,-61,3,teal],[72,-57,2,teal],[84,-49,1,ochre],[81,-66,1,blue]])
   container(x,z,c,h);
  loadingBay(-35,-56,rust);loadingBay(24,-60,blue);loadingBay(69,-48,ochre);
  for(const [x,z] of [[-82,-56],[-80,-56],[-31,-66],[-12,-51],[13,-62],[37,-58],[59,-54],[82,-59]])fieldProp('crate',x,z);
  for(const [x,z] of [[-33,-48],[-22,-49],[-6,-48],[29,-48],[62,-47],[80,-50]])fieldProp('fuel',x,z);
  for(const [x,z] of [[-81,-72],[-79,-72],[-78,-74],[-39,-75],[-17,-74],[9,-73],[11,-73],[36,-77],[67,-74],[69,-74],[69,-76]])fieldProp('crate',x,z);
  // Tank farm service bays and a pair of road incidents.
  fieldProp('wreck',23,17);fieldProp('wreck',26,-26,1);
  fieldProp('sedan',-51,12,1);fieldProp('sedan',-52,-35);
  fieldProp('truck',25,-9);fieldProp('truck',-25,-28,2);
  fieldProp('forklift',-25,3);
  for(const [x,z] of [[-25,6],[-27,6],[-13,16],[31,16],[33,16],[28,-6],[-35,-6],[-35,-4],[-30,-27],[13,-39],[-81,-26]])fieldProp('crate',x,z);
  for(const [x,z] of [[-18,16],[27,12],[10,-9],[-39,-14],[37,-39],[-10,-32],[-68,-33]])fieldProp('fuel',x,z);
  for(const [x,z] of [[22,-10],[22,-9],[-23,-33],[-22,-33],[12,4],[-61,-26]])fieldProp('drum',x,z);
  for(const [x,z,s,n] of [[16,10,1,2],[-33,10,-1,3],[33,-12,-1,1],[-16,-12,-1,2],
   [-33,-33,1,1],[16,-33,1,3],[33,-33,1,2],[-78,-33,1,2]])manifold(x,z,s,n)
 }
 function terminal(){
  const land=site(0,0);
  for(let i=-98;i<=98;i+=2.6)for(const s of [-1,1]){
   const r=3+rand()*4;
   prop(i,94+rand()*4,.7,r,r,rand()*4+1,0x8a785f,rock,land);
   if(i> -87)prop(s*(94+rand()*4),i,.72,r,r,2+rand()*4,0x847760,rock,land)
  }
  batchParts(land);
  road(0,-10.5,8,63);road(0,63.5,8,69);
  stripe(0,25,8.68,8,0x595858,.018);
  stripe(0,-64,182,44,0x756f63);
  for(const s of [-1,1]){
   road(s*46,-10.5,6,63);road(s*46,43.5,6,29);
   stripe(s*46,25,6.68,8,0x595858,.018);
   road(s*23.5,25,7,38.32,true);road(s*70,25,7,41.32,true);
   for(const x of s<0?[14,37,61,79]:[14,53]){
    cabin(s*x,68,9,6,0xba9564,x===14?'PORT ISABEL   •   TX':'GULF FREIGHT',0x536367);
    fieldProp('suv',s*x,74);
    fieldProp('sand',s*(x-3),60);
    fieldProp('rock',s*(x+4),82);
    fieldProp('cactus',s*(x-5),80)
   }
   for(const x of s<0?[9,28,54,76]:[9,60]){
    container(x*s,44,0x766744);container((x+5)*s,49,0x8a4931);
    fieldProp('crate',x*s,47);fieldProp('fuel',(x-4)*s,45);
    fieldProp('sand',x*s,x===28?29.8:34)
   }
   for(const x of [16,33,61,78])for(const z of [10,-12,-33]){
    if(s>0&&x>50)continue;
    if(s<0&&x>50&&z!==-33){
     const stacks=x===61
      ? z===10?[[-3,3,1],[2,-1,3],[.5,-6,2]]:[[0,6,2],[-2,2,1],[.5,-5,1],[-1,-8,1]]
      : z===10?[[1,5,2],[-1,2,2],[-3,-4,1]]:[[-3,3,3],[4,3,1],[0,-1,2],[3,-6,1]];
     for(const [dx,dz,h] of stacks)container(-x+dx,z+dz,dx<0?0x983820:dx>1?teal:0xb47d31,h);
     continue
    }
    const tank=site(s*x,z,9,9,7);
    prop(0,0,3.45,9,9,6.9,0xc1bda5,pole,tank);
    for(const y of [.28,4.97,6.92])prop(0,0,y,9.15,9.15,.23,y>4&&y<6?0xb94f2f:iron,pole,tank);
    prop(0,0,7.2,1.7,1.7,.62,iron,pole,tank);
    for(const a of [-.45,.45])prop(a,4.58,3.66,.1,.12,7.32,iron,box,tank);
    for(let j=1;j<18;j++)prop(0,4.61,j*.41,.94,.13,.061,iron,box,tank);
    signBoard(tank,'GULF • '+x,0,0,3,3).geometry=new T.CylinderGeometry(4.62,4.62,.8,14,1,true,s>0?-.94:.24,.7);
    batchParts(tank);
   }
   for(const z of [17,-3,-24,-40]){
    fieldProp('sand',s*6,z);fieldProp('sand',s*41,z)
   }
   for(let j=0;j<7;j++){
    const x=s*(7+12*j);
    fieldProp('sand',x,-79);
   }
   fieldProp('sand',s*50,-64);fieldProp('sand',s*4,54);
   fieldProp('fuel',s*7,53);fieldProp('wreck',s*9,26);
   fieldProp('sand',s*33,27);
   cabin(s*30,33,6,4,0xb08a59,s>0?'PORT SECURITY':'FIRST AID');
   cabin(s*17,-51,5,4,0x998971,'CUSTOMS');
   supplies.push(fieldCache(s*17,-46,'Customs locker'));
   battery(s)
  }
  yards();
  cabin(74,64,12,6,0xdac091,'PORT ADMINISTRATION',0x374d62,1.4);
  fieldProp('sedan',68,73);fieldProp('suv',76,73);
  cabin(-71,-53,11,6,0x976454,'BONDED WAREHOUSE',0x455561,1.3);
  for(const [i,[x,z]] of [[71,69.3],[72.3,69.8],[-69,-48],[-70.7,-48.1]].entries()){
   const w=ranchHand(x,z,0x374459,i%2?0x302523:0x655239,'dock');
   w.root.name='Dock worker';w.root.rotation.y=i%2?-.65:.57;
   w.pose(i,false,'fear');workers.push(w)
  }
  fieldProp('wreck',0,58);fieldProp('sand',0,-38);fieldProp('sand',0,-76);
  supplies.push(fieldCache(-30,38,'Depot supplies'));
  for(let i=-88;i<89;i+=2){
   stripe(i,-85.4,1,.22,0xffbd42,.04);
   prop(i,-86,.31,.43,.43,.88,iron,pole)
  }
 }
 return {battery,cutter,container,title:'Last Tide',impact:()=>warning.visible,brief:'Port Isabel, Texas. '+(kids?'Blue':'The Chino-Russian invasion force')+' has deployed two mobile guns covering the Gulf channel. Fight through the tank farm to the docks. Right-click any red drum at each gun to ignite its magazine. Move your troops OUT of red circles before shells land. Signal the relief fleet at the pier, then hold it until the cutters arrive.',ground:0x998b70,
 build(){
  terminal();
  waves.push(water(0,-96,230,20));
  const sea=site(0,-136);
  prop(0,0,.018,250,60,.04,0x387885,box,sea).castShadow=false;
  for(let i=0;i<350;i++)prop(95*Math.sin(42*i),13+15*Math.cos(17*i),.049,1.23,.048,.012,0x509695,box,sea);
  batchParts(sea);
  for(const s of [-1,1]){
   cutter(s*9,-102);
   if(s<0)continue;
   const crane=site(77,-82,2.5,2.5,6);
   for(const dx of [-1,1])for(const dz of [-1,1]){
    prop(dx,dz,3.16,.4,.41,6.32,0xcc792b,box,crane);
    prop(dx,dz,1.23,.46,.46,1.4,iron,box,crane)
   }
   prop(0,0,6.42,3,3,.58,iron,box,crane);
   prop(0,0,7.3,2.26,2.18,1.54,0xe6a32f,box,crane);
   prop(0,0,7.56,2.29,2.21,.71,0x223947,box,crane);
   for(const y of [8.25,9.2])prop(0,-3,y,.74,12,.24,0xffab28,box,crane);
   for(let j=0;j<16;j++)prop(0,2.6-j*.72,8.72,.47,.18,1.18,0xd47320,box,crane).rotation.x=j%2?.63:-.63;
   prop(0,-8.5,6.3,.063,.063,4.1,iron,pole,crane);
   prop(0,-8.5,4.3,.46,.46,.57,0xffac33,box,crane);
   batchParts(crane);
  }
  cutter(0,-105);for(const g of fleet)g.visible=false;
  aid=fieldCache(30,38,'Port security');
  quay=holdSite(0,-82,2.3,'Signal pier');quay.circle.visible=false;
  warning=fieldZone(0,0,weapons.shellRadius,0xff2929);warning.visible=false;
  const disc=new T.Mesh(new T.CircleGeometry(weapons.shellRadius,48),new T.MeshBasicMaterial({color:0xff2412,transparent:true,depthWrite:false}));
  warning.add(disc)
 },
 deploy(){
  fieldSquad(0,82,['commander','rifle','medic','engineer','scout','gunner','rifle']);fieldUnit('tank',-5,82);
  for(const s of [-1,1]){
   sentries([[s*6,52],[s*27,41,'rifle',[[s*18,39],[s*41,39]]],
    [s*40,15],[s*9,13,'rifle',[[s*8,14],[s*8,-6]]],
    [s*43,-25,'gunner'],[s*6,-41],[s*51,-66,'rifle'],[s*60,-72,'gunner'],
    [s*32,-72,'rifle',[[s*32,-71],[s*12,-71]]],[s*16,-81]])
  }
  sentries([[1,-5,'tank'],[1,-77,'gunner'],
   [60,66,'rifle',[[60,66],[65,56]]],[79,56],[-68,21,'gunner'],[-55,6],
   [66,6,'rifle',[[66,6],[66,-33]]],[72,-25],[-67,-59],[-78,-48,'gunner']])
 },
 tick(dt){
  for(const [i,w] of workers.entries())if(D(focus,w.root.position)<zoom*1.6)w.pose(clock+i,false,'fear');
  waves.forEach(f=>f());aid();supplies.forEach(f=>f());
  if(!rescued&&team().some(u=>!u.tank&&D(u.p,V(30,38))<1.4)){
   rescued=true;
   fieldUnit('medic',29,39.7);fieldUnit('gunner',31.5,39.7);fieldUnit('bazooka',28,38.7);
   say('Port security reporting for duty!');refresh()
  }
  for(const b of batteries)cookoff(b);
  const guns=batteries.filter(b=>b.active);
  if(warning.visible){
   warning.children[0].material.opacity=.22+.14*Math.sin(clock*12);
   if(clock>=next){
    warning.visible=false;detonate(warning.position.clone(),{enemy:true});next=clock+10
   }
  }else if(guns.length){
   if(!next&&team().some(u=>u.p.z<16))next=clock+5;
   if(next&&clock>=next){
    const v=team().sort((a,b)=>a.p.z-b.p.z)[0];
    warning.position.set(v.p.x,.062,v.p.z);warning.visible=true;
    next=clock+4;sound(366,.13,.32);say('ARTILLERY! Move your troops OUT of the red circle!')
   }
  }
  if(guns.length||batteries.some(b=>b.stage<3)||warning.visible)return;
  if(!arrival){
   quay.circle.visible=true;
   if(!quay.update(dt,2))return;
   arrival=clock+23;speak(ridge.hero,'Bring them in! Watch our backs!',4);
   for(const s of [-1,1])raidFrom(24*s,-70,[[0,-82],[s*5,-81,'gunner']]);
   raidFrom(0,-52,[[0,-80,'tank']])
  }
  if(!launch&&clock>=arrival&&team().some(u=>D(u.p,quay)<4)&&!units.some(u=>alive(u)&&u.enemy&&D(u.p,quay)<7)){
   this.cinematic=true;launch=clock;rangeView(V(0,-91),27,.27,28);sound(128,.42,.57)
  }
  if(launch){
   fleet.forEach((g,i)=>{
    const t=clock-launch-(i===2?0:.72);
    g.visible=true;g.position.z=-110+18.5*smooth(t/5);
    g.userData.ramp.rotation.x=-1.28+1.78*smooth((t-4.9)/.9);
    g.rotation.z=.035*Math.sin(clock*3+i)
   });
   if(clock-launch>6.8)fieldWin('Fleet ashore • Campaign complete')
  }
 },
 objectives(){
  return {main:[...batteries.map(b=>['Disable the '+(b.s<0?'west':'east')+' gun',!b.active]),
   (quay.circle.visible||arrival)&&['Signal the relief fleet',arrival],arrival&&['Hold the pier for the cutters',launch]],
   optional:[['Rally port security',rescued]]}
 },
 goal(){
  if(launch)return 'Fleet approaching';
  const n=batteries.filter(b=>b.active).length;
  if(warning.visible)return 'ARTILLERY • Move OUT of the red circle! Impact in '+Math.ceil(next-clock)+' s';
  return n?'Port Isabel • Right-click a red drum at each mobile gun. '+(2-n)+'/2 disabled':batteries.some(b=>b.stage<3)?'Magazine exploding • Stand back!':!arrival?'Signal the fleet at the pier for 2 s.':clock<arrival?'Defend the pier. Relief in '+Math.ceil(arrival-clock)+' s.':'Return to the pier and clear Blue within 7 m.'
 },
 markers(){
  const pins=batteries.filter(b=>b.active).map(b=>[b.drums[0].x,b.drums[0].z,b.s<0?'West gun • Fuel':'East gun • Fuel','#ff7355']);
  if(warning.visible)pins.unshift([warning.position.x,warning.position.z,'MOVE OUT • '+Math.ceil(next-clock)+' s','#ff6555']);
  if(!pins.length)pins.push(quay.marker());
  if(!rescued&&!arrival)pins.push([30,38,'Port security','#92ffbf']);
  return pins
 }
 }
}
