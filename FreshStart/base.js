'use strict';
// The switchyard is the only defensible patch of level ground between three passes.
function baseMission(){
 const hub=V(0,6),radius=3.8,deadline=112,caches=[],drops=[];
 const waves=[
  [16,'North road',{N:'rrrrr'}],
  [39,'West pass',{W:'rrgrr',N:'rr'}],
  [62,'Both flanks',{W:'grrr',E:'rrgrr'}],
  [87,'Armor north + both flanks',{N:'trrr',E:'rrgr',W:'rgrr'}]
 ];
 const roster=[['rifle','Rifle',2,4],['medic','Medic',3,5],['gunner','Gunner',4,6],['bazooka','Bazooka',5,7]];
 let credits=6,wave=0,breach=0,losing=false,queue=[],armor=false,door,dish,beacon,zone,signal=0,convoy,departed,stash;
 function landscape(){
  dc.save();dc.scale(2048/76,2048/76);dc.translate(38,38);
  function stroke(path,w,c){
   dc.beginPath();for(const [x,z] of path)dc.lineTo(x,z);
   dc.lineJoin='round';dc.strokeStyle=c;dc.lineWidth=w;dc.stroke()
  }
  for(const path of [
   [[0,-38],[0,-10],[0,6],[0,14]],
   [[-38,-4],[-21,1],[-12,5],[0,6],[12,5],[21,1],[38,-4]],
   [[-38,21],[38,21]],
   [[-11,21],[-8,16],[-8,6]]
  ]){
   stroke(path,5.9,'#55442750');stroke(path,5.25,'#b99360bf');
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const offset=side*(.89+j*.11);
    stroke(path.map(([x,z])=>path[0][0]===0?[x+offset,z]:[x,z+offset]),.075,'#69462759')
   }
  }
  dc.fillStyle='#a4997c';dc.fillRect(-6,2,12,16);
  for(let i=-6;i<=6;i+=2)stroke([[i,2],[i,18]],.035,'#6f6351');
  for(let i=2;i<=18;i+=2)stroke([[-6,i],[6,i]],.035,'#6f6351');
  for(let i=0;i<11000;i++){
   dc.fillStyle=i%2?'#ffe6b528':'#271c122a';
   dc.fillRect(rand()*54-27,rand()*54-27,.08+rand()*.19,.08)
  }
  // Painted stand-off lines at the entrances and a faded muster stencil.
  dc.fillStyle='#fed59898';
  for(let i=0;i<13;i++){
   dc.fillRect(-4.4+i*.7,10.65,.46,.18);
   dc.fillRect(-2.45+i*.39,-.23,.23,.11)
  }
  dc.font='bold 1.1px Arial';dc.textAlign='center';dc.fillText('S  /  05',0,11.94);
  dc.restore();
  const brush=new T.Group();scene.add(brush);
  for(let i=0;i<135;i++){
   const x=Math.sin(i*73)*19,z=Math.cos(i*17)*18;
   if(Math.abs(x)<6||Math.abs(z-(7-Math.abs(x)*.28))<3.6||Math.abs(x+8)<3.3&&z>3)continue;
   for(let j=0;j<7;j++){
    const h=.18+.14*Math.cos(j*i);
    prop(x+j*.092,z+.24*Math.cos(j),h*.5,.087,.11,h,j%3?0x7d803d:0xac9953,leaf,brush).rotation.z=.7*Math.sin(i*j)
   }
  }
  batchParts(brush)
 }
 function barracks(x=0,z=15){
  const hut=site(x,z,8,4,3.3);
  const part=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,hut);
  part(0,0,.18,8.3,4.2,.36,0x716957);
  part(0,0,1.33,8,4,2.32,0x8f955c);
  for(const s of [-1,1]){
   part(0,s*1.03,2.81,8.54,2.31,.12,0x35453e).rotation.x=s*.36;
   for(let i=-4;i<=4;i++)part(i,s*1.03,2.88,.068,2.31,.064,0x667467).rotation.x=s*.36;
   for(let i=-3;i<=3;i++)part(i,s*2,1.29,.14,.11,2.36,0x565439);
   for(const x of [-2.5,2.5]){
    part(x,s*2.05,1.49,1.86,.1,1.07,0x534935);
    part(x,s*2.11,1.49,1.69,.06,.86,0xf8cb77);
    for(let j=-1;j<=1;j++)part(x+j*.43,s*2.15,1.49,.05,.054,.93,0x584a34);
    part(x,s*2.15,1.53,1.71,.062,.055,0x584a34)
   }
  }
  part(0,-2.06,1.24,1.65,.12,2.38,0x232926);
  part(0,-2.23,.1,1.9,.62,.2,0x77715a);
  part(0,.03,3.26,8.62,.17,.14,0x292f2c);
  part(3.45,.12,3.38,.31,.31,1.6,0x363d33,pole);
  part(3.45,.12,4.19,.44,.44,.13,0x575e53,pole);
  for(let j=0;j<4;j++)part(0,0,2.56+j*.18,7.98,3.33-j,.16,0x677147);
  part(0,2.1,1.21,1.7,.12,2.34,0x43362b);
  for(const x of [-.38,.38]){
   part(x,2.18,1.21,.72,.06,2.21,0x79553d);
   part(x*.45,2.24,1.22,.07,.1,.29,0xc78d54)
  }
  for(let j=-2;j<=2;j++)part(4.08,j*.61,.86,.11,.47,1.58,0x596045);
  signBoard(hut,'BARRACKS',0,2.25,2.37,3.24,'#823625');
  batchParts(hut);
  door=part(0,-2.16,1.23,1.52,.1,2.22,0x624834);
  // The illuminated dish slews to track the convoy as the broadcast goes out.
  dish=new T.Group();hut.add(dish);dish.position.set(-2.3,4.18,0);
  part(-2.3,0,3.55,.22,.22,1.07,iron,pole);
  part(-2.3,0,4.06,.28,.28,.23,iron,ball);
  const bowl=new T.Mesh(new T.SphereGeometry(1,20,7,0,Math.PI*2,0,1.45),new T.MeshStandardMaterial({color:0xc3c1ad,side:T.DoubleSide}));
  const pivot=new T.Group();dish.add(pivot);pivot.rotation.x=.87;pivot.translateY(.15);
  bowl.scale.y=.48;bowl.rotation.x=Math.PI;bowl.position.y=.48;pivot.add(bowl);
  prop(0,0,-.115,.124,.124,.235,iron,pole,pivot);
  prop(0,0,.47,.065,.065,.94,iron,pole,pivot);
  prop(0,0,.94,.24,.24,.19,ivory,ball,pivot);
  beacon=part(0,-2.22,2.53,.33,.31,.26,ivory,ball);
  beacon.material=new T.MeshBasicMaterial({color:0xffbf44});return hut
 }
 function build(){
  landscape();barracks();
  for(const s of [-1,1]){
   for(const [x,z] of [[19,14],[16,17],[13,16],[20,17],[21,12],[10,-13],[14,-16],[16,-12],[20,-11],[18,-19],[8,-19],[6,-17],[13,-5]])fieldProp('tree',x*s,z);
   for(const [x,z] of [[8,-8],[12,-13],[19,-14],[17,15],[13,17],[21,16]])fieldProp('rock',x*s,z);
   fieldProp('fuel',s*14,-1);
   fieldProp('sand',s*5.9,5.65,1);
   fieldProp('crate',s*7.9,11);
   fieldProp('drum',s*6.4,11.4);
   fieldProp('sand',s*9.8,14,1);
   fieldProp('rock',s*10.4,8.6);
   const p=V(s*10,-3),g=fieldCase(p.x,p.z,false),crate=destructible({x:p.x,z:p.z,w:.88,d:.56,h:.44},'fixture',[g]);blocks.push(crate);
   const mark=fieldZone(p.x,p.z,2.2,0x57e9cb);
   caches.push({p,mark,crate,g})
  }
  stash=medicalSupplies(-6,-15.5);
  fieldProp('sand',0,1.35);
  fieldProp('wreck',-4.3,-7,1);
  fieldProp('suv',4.6,-12,1);
  fieldProp('fuel',-2.3,-10);
  fieldProp('fuel',2.32,-16);
  fieldProp('sedan',-14,8,1);
  fieldProp('tree',14,10);
  fieldProp('rock',16,-5);
  zone=fieldZone(hub.x,hub.z,radius)
 }
 function deploy(){
  speak(fieldUnit('commander',0,6),'Keep this uplink open. Muster at the barracks!',5);
  fieldUnit('rifle',-1.3,2.27);
  fieldUnit('scout',2,4);
  fieldUnit('rifle',4.9,5.3,false,Math.PI/2)
 }
 function buy(role,cost,duration){
  if(paused||ended)return;
  if(credits<cost)return say('Need '+(cost-credits)+' more supplies. Look for teal caches.');
  if(role==='armor'){
   if(armor)return;
   armor=true;for(const u of team()){u.hp+=30;u.max+=30}
   say('Flak jackets issued. All current and future troops gain 30 HP.')
  }else{
   if(queue.length>=3)return say('Barracks queue full.');
   queue.push({role,ready:Math.max(clock,queue.at(-1)?.ready||0)+duration})
  }
  credits-=cost;sound(515,.05,.15);refresh()
 }
 function actions(button){
  for(const [role,name,cost,time] of roster)button('Train '+name+' · '+cost,()=>buy(role,cost,time)).title='Ready in '+time+' seconds at the south barracks.';
  if(!armor)button('Flak jackets · 5',()=>buy('armor',5)).title='+30 HP for every soldier, including recruits.'
 }
 function train(dt){
  const order=queue[0],open=order&&order.ready-clock<.95;
  door.position.x+=clamp((open?1.46:0)-door.position.x,-dt*3,dt*3);
  if(!order||order.ready>clock)return;
  const x=[0,-1,1,-2,2,-3,3,-4,4].find(x=>!hit(x,12)&&!units.some(u=>alive(u)&&D(u.p,V(x,12))<.9));
  if(x===undefined)return;
  const u=fieldUnit(order.role,x,12);
  if(armor){u.hp+=30;u.max+=30}
  queue.shift();
  u.path=route(u.p,V((units.length%5-2)*1.25,8.5));
  speak(u,'Ready for orders!',2);refresh()
 }
 function attack([,name,lanes]){
  sound(185,.09,.48);say('Contact! '+name);
  for(const [lane,roster] of Object.entries(lanes)){
   const side=lane==='E'?1:lane==='W'?-1:0;
   [...roster].forEach((type,i)=>{
    const offset=(i-(roster.length-1)*.5)*1.25;
    const u=fieldUnit(type==='t'?'tank':type==='g'?'gunner':'rifle',side?side*21:type==='t'?0:offset,side?1+offset:-21+(type==='t'?2:0),true,-side*Math.PI/2);
    const target=[side*1.8+offset*.4,6+offset*.35];
    const approach=side?[side*9,5+offset]:[offset,-4];
    const flank=side?[side*6,offset<0?1.7:9.25]:[offset<0?-3.65:3.65,.5];
    patrolUnit(u,type==='t'?[[0,-4]]:type==='g'?[approach]:[approach,flank,target],false)
   })
  }
 }
 function drop(p){
  if(rand()<.25){
   const drop=fieldCase(p.x,p.z,false,true);fogObject(drop);drops.push(drop)
  }
 }
 function tick(dt){
  if(operation.cinematic){
   const t=clock-departed;
   convoy.position.x=t*9-23;
   if(t>1)focus.x=13*smooth((t-1)/5);
   if(t>6.1)fieldWin('Convoy through the pass');
   return
  }
  train(dt);
  dish.rotation.y=Math.sin(clock*.83)*1.17;
  const friends=team();
  stash();
  for(let i=drops.length-1;i>=0;i--){
   const g=drops[i];
   if(!g.opened&&!friends.some(u=>D(u.p,g.position)<1.35))continue;
   g.opened??=clock;openSupply(g,(clock-g.opened)*3);
   if(g.userData.contents.visible)continue;
   drops.splice(i,1);credits++;say('Recovered +1 supply.');refresh()
  }
  for(const item of caches)if(item.mark.visible){
   if(item.crate.destroyed){item.mark.visible=false;continue}
   if(item.opened||friends.some(u=>D(u.p,item.p)<2.2)){
    item.opened??=clock;openSupply(item.g,(clock-item.opened)*2);
    if(item.g.userData.contents.visible)continue;
    item.collected=true;item.mark.visible=false;credits+=3;
    say('Quartermaster cache secured. +3 supplies.');sound(880,.07,.19)
   }
  }
  if(wave<waves.length&&clock>=waves[wave][0]){
   attack(waves[wave++]);credits+=3;
   if(wave===1)speak(ridge.hero,'Get flak jackets early. Have a bazooka ready for wave four!',6)
  }
  const held=friends.some(u=>D(u.p,hub)<radius);
  const blue=units.some(u=>u.enemy&&alive(u)&&D(u.p,hub)<radius);
  losing=blue&&!held;
  breach=clamp(breach+dt*(losing?1:-1.5),0,7);
  zone.material.color.setHex(blue?0xff4832:held?0xffcd49:0xff9942);
  beacon.material.color.setHex(blue?0xff4c23:clock%1<.45?0xffde66:0x634d31);
  if(breach>=7)return fieldLoss('Uplink captured');
  if(clock>=deadline&&held&&!blue){
   signal+=dt;dish.rotation.y=0;zone.material.color.setHex(0x62fff0);
   if(signal>=3){
    operation.cinematic=true;departed=clock;
    rangeView(V(0,19,1.25),12,-.37,21);
    convoy=site(-23,21);
    for(let i=0;i<3;i++){
     const car=new T.Group();convoy.add(car);car.position.x=-i*7;
     civilianVehicle(car,'suv',4.97,[0x506147,0xd6c390,0x506147][i]);
     prop(-.53,0,2.02,1.98,1.64,.11,iron,box,car);
     for(const z of [-.44,.44]){
      prop(-.53,z,2.28,1.76,.74,.49,0xb79457,box,car);
      for(const x of [-1.1,.05])prop(x,z,2.29,.1,.77,.51,0x51452d,box,car)
     }
     batchParts(car)
    }
    sound(351,.08,.55);sound(462,.06,.69)
   }
  }else signal=0
 }
 function goal(){
  const next=waves[wave],order=queue[0];
  const alert=losing?'Uplink falling! Enter the ring in '+Math.ceil(7-breach)+'s.':clock>=deadline?'Hold the ring clear for '+Math.ceil(3-signal)+'s to transmit.':'Protect the ring for '+Math.ceil(deadline-clock)+'s. '+(next?'Wave '+(wave+1)+'/4 · '+next[1]+' in '+Math.ceil(next[0]-clock)+'s.':'Final wave!');
  return alert+' Barracks · '+credits+' supplies'+(order?' · '+order.role+' '+(order.ready<=clock?'clear exit':Math.ceil(order.ready-clock)+'s')+' ('+queue.length+')':'.')
 }
 function markers(){
  const list=[[0,6,losing?'STOP CAPTURE':'UPLINK']];
  for(const item of caches)if(item.mark.visible)list.push([item.p.x,item.p.z,'+3 SUPPLIES','#56e2ce']);
  if(wave<waves.length&&waves[wave][0]-clock<9)for(const lane in waves[wave][2]){
   const [x,z]=({N:[0,-18],W:[-20,1],E:[20,1]})[lane];
   list.push([x,z,'INBOUND','#ff4e28',true])
  }
  return list
 }
 function objectives(){
  const collected=caches.filter(c=>c.collected).length;
  return {main:[['Defend the uplink through four waves',clock>=deadline],
   clock>=deadline&&['Transmit the signal · 3 s',departed]],
   optional:[['Collect supply caches · '+collected+'/'+caches.length,collected===caches.length,caches.some(c=>c.crate.destroyed&&!c.collected)]]}
 }
 return {drop,objectives,barracks,title:'Fort Switchback',brief:'Protect the convoy uplink. Seven seconds of uncontested Blue control will cut the signal. Train at the south barracks with the buttons below. Each wave delivers three supplies. Walk to the teal caches for more.',clearEdge:(x,z)=>Math.abs(z-21)<4||Math.abs(x)<4&&z<0,ground:0x8c8e56,edge:0x796d5e,build,deploy,tick,actions,goal,markers}
}
