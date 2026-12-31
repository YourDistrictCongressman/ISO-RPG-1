'use strict';
// Bonus mission: a night drill in the high timber. bigfoot.js has the model and its poses.
// Everything the beasts do lives here. In the unit list they are enemies with `beast` set, so the
// squad sees, targets and shoots them like anyone else, and damage() hands the hits to them.
function eyeShine(){
 if(!eyeShine.map){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,31);
  if(r?.addColorStop)for(const [t,k] of [[0,'#fff0e0ff'],[.1,'#ff5a34ff'],[.24,'#ff1a08a0'],[1,'#ff000000']])r.addColorStop(t,k);
  g.fillStyle=r;g.fillRect(0,0,64,64);eyeShine.map=new T.CanvasTexture(c)
 }
 const g=new T.Group();
 for(const q of [-1,1]){const s=new T.Sprite(new T.SpriteMaterial({map:eyeShine.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(.44);s.position.x=q*.075;g.add(s)}
 g.visible=false;scene.add(g);return g
}
const beasts=[],inWoods=v=>clamp(v,4-fieldLimit,fieldLimit-4);
// No two in a row go down the same way until every way has been seen.
function endings(){
 if(endings.used.size>3)endings.used.clear();
 const left=['back','side','sit','knees','front'].filter(k=>!endings.used.has(k)),k=left[Math.floor(Math.random()*left.length)];endings.used.add(k);return k
}
endings.used=new Set();
function beastUnit(x,z,{silver=false,hp=2400,name='beast'}={}){
 if(kids)hp*=.6;
 const m=sasquatchModel(x,z,{silver}),eyes=eyeShine(),yaw0=Math.random()*6;
 m.root.traverse(o=>o.isMesh&&fogObject(o));m.root.visible=false;m.root.userData.floor=0;m.root.rotation.y=yaw0;
 const mark=ring(.8,0xff3b22);mark.visible=false;scene.add(mark);
 const model=new T.Object3D(),u={root:m.root,p:m.root.position,model,bones:{head:m.head},circle:mark,enemy:true,actor:true,beast:true,role:'beast',name,hp,max:hp,kneel:0,ammo:0,cd:0,seed:x+z,path:[],lastHit:-9,flinch:-9,silver};
 let state='wait',since=0,phase=0,speed=0,yaw=yaw0,target=null,path=[],plan=0,goal=null,done=null,hurtSum=0,breaks=0,roared=false,side=1,held=null,halves=null,grip=0,ripAfter=0,parked=true,spotted=-9,struck=false,fallen=null,slide=0,ending='back',P=m.base(),from=P,blend=1,landed=false,shine=0,step=0,shotFrom=null;
 const set=s=>{if(s!==state){from=P;blend=0}state=s;since=0;landed=false};
 const prey=()=>team().filter(v=>!v.tank&&!v.actor);
 const alone=v=>prey().filter(o=>o!==v&&D(o.p,v.p)<4).length;
 // It wants whoever is near and has nobody beside them. The Commander is in the thick of it less often.
 const worth=v=>D(v.p,u.p)+alone(v)*1.6+(v===ridge.hero?7:0);
 const choose=()=>prey().sort((a,b)=>worth(a)-worth(b))[0];
 const turn=(to,dt,rate=7)=>{yaw+=clamp(wrap(to-yaw),-rate*dt,rate*dt)};
 const toward=p=>Math.atan2(p.x-u.p.x,p.z-u.p.z);
 const cry=(kind,p=u.p,gain=1)=>report(kind,p,'',gain);
 // Follow the planned way at a given pace. True once there.
 function go(to,v,dt){
  if(clock>=plan){plan=clock+.4;path=route(u.p,to,.42)}
  while(path.length&&D(path[0],u.p)<.3)path.shift();
  const next=path[0]||to,d=D(next,u.p);speed+=clamp(v-speed,-14*dt,9*dt);
  if(D(to,u.p)<.35){speed=0;return true}
  const a=toward(next);turn(a,dt,9);
  const k=Math.min(d,speed*dt),q=V(u.p.x+Math.sin(a)*k,u.p.z+Math.cos(a)*k);
  if(!hit(q.x,q.z,.2)||hit(u.p.x,u.p.z,.2))u.p.set(q.x,heightAt(q.x,q.z),q.z);else plan=0;
  phase+=k/m.stride(Math.max(speed,.4));
  if(Math.floor(phase*2)!==step){step=Math.floor(phase*2);if(speed>3)cry('tread')}
  return false
 }
 // Somewhere the squad can't see, off to one side of where it last came from.
 function hideout(range){
  const c=prey().reduce((p,v)=>p.add(v.p),V(0,0)).divideScalar(Math.max(1,prey().length)),a0=Math.atan2(u.p.x-c.x,u.p.z-c.z);
  for(let i=0;i<18;i++){
   const a=a0+(i%2?1:-1)*(.5+.17*i),x=inWoods(c.x+Math.sin(a)*range),z=inWoods(c.z+Math.cos(a)*range);
   if(!hit(x,z,.6)&&!prey().some(v=>D(v.p,V(x,z))<range*.6)&&!inTeamSight(prey(),V(x,z)))return V(x,z)
  }
  return V(inWoods(c.x+Math.sin(a0)*range),inWoods(c.z+Math.cos(a0)*range))
 }
 // A blow lands on everyone in front of it and throws them back.
 function blow(power,reach,throwing){
  let any=false;
  for(const v of prey())if(D(v.p,u.p)<reach&&Math.abs(wrap(toward(v.p)-yaw))<1.15){
   any=true;const away=toward(v.p);
   damage(v,kids?Math.round(power*.6):power,u.p,false,false,v.p.clone().add(V(0,0,1.1)));
   if(alive(v)){v.startled=clock+.9;v.path=[];v.shove={x:Math.sin(away)*throwing,z:Math.cos(away)*throwing,until:clock+.38}}
  }
  return any
 }
 function grab(v){
  held=v;grip=0;struck=true;v.actor=true;v.path=[];v.focus=v.slot=null;v.selected=false;v.circle.visible=false;v.beheld=u;ripAfter=clock+(u.silver?7:10);
  set('grab');cry('beastroar');refresh()
 }
 function carry(){
  m.root.updateMatrixWorld(true);
  const [a,b]=m.fists(),axis=b.clone().sub(a).normalize(),mid=a.add(b).multiplyScalar(.5);
  return {a:mid.clone().addScaledVector(axis,-.5),mid,axis}
 }
 function drop(hurt){
  const v=held;held=null;if(!v)return;
  v.actor=false;v.beheld=null;v.root.quaternion.identity();v.root.rotation.set(0,yaw,0);
  const p=[1.1,1.5,-1.1].map(k=>V(u.p.x+Math.sin(yaw)*k,u.p.z+Math.cos(yaw)*k)).find(p=>!hit(p.x,p.z,.3))||u.p;
  v.p.set(p.x,heightAt(p.x,p.z),p.z);v.startled=clock+1.4;
  if(hurt&&alive(v))damage(v,hurt,u.p,false,false,v.p.clone().add(V(0,0,1)))
 }
 function rip(){
  const v=held,{mid,axis}=carry();
  // Kid's Mode has bear hugs. The friend gets put down for a nap.
  if(kids||godMode){drop(kids?v.hp+1:1);return}
  held=null;v.beheld=null;v.actor=false;const n=effects.length;v.rent=true;
  damage(v,v.hp+1,u.p,true,true);
  halves=effects.slice(n).filter(e=>e.region==='top'||e.region==='legs').map(e=>{e.held=true;return {e,s:e.region==='top'?1:-1,off:e.m.position.clone().sub(mid),q:e.m.quaternion.clone()}});
  spray(mid,false,1.7,null);spray(mid.clone().addScaledVector(axis,.25),false,1.5,null);cry('rend',mid);
  const near=prey().filter(o=>D(o.p,u.p)<13);for(const o of near)o.startled=clock+.7;
  if(near[0])speak(near[Math.floor(Math.random()*near.length)],['It tore them in half!','Oh God. Oh God.','Shoot it! Shoot it!'][Math.floor(Math.random()*3)],3)
 }
 function letGo(){
  if(halves)for(const {e,s} of halves){e.held=false;const a=yaw+s*1.5;e.v.set(Math.sin(a)*2.4,1.2,Math.cos(a)*2.4)}
  halves=null
 }
 function think(dt){
  since+=dt;
  if(ended&&!['wait','leave','grab'].includes(state))set('wait');
  if(state==='wait'){speed=0;return m.idle(clock+u.seed)}
  // Crossing between the trees, as it does before anybody has made it angry.
  if(state==='cross'){if(go(goal,goal.pace||4.6,dt)){const f=done;set('wait');f?.()}return m.run(phase,speed)}
  if(state==='lurk'){speed=0;if(target=choose())turn(toward(target.p),dt,3);if(since>goal){roared=false;set('charge')}return m.idle(clock+u.seed)}
  if(state==='charge'){
   if(clock>=plan||!target||!alive(target)||target.actor)target=choose();
   if(!target){set('wait');return P}
   const d=D(target.p,u.p);
   if(!roared&&(d<10&&clear(u.p,target.p,.05)||u.bluff&&d<6)){roared=true;speed=0;set('roar');cry('beastroar');return P}
   if(d<1.5){
    speed=0;const frail=target.hp<.45*target.max;
    if(clock>ripAfter&&target!==ridge.hero&&prey().length>2&&(frail||Math.random()<.6))grab(target);
    else{side=wrap(toward(target.p)-yaw)>0?1:-1;set(Math.random()<.55?'smash':'swipe');cry('beastgrowl')}
    return P
   }
   go(target.p,u.silver?7.4:8.4,dt);return m.run(phase,speed)
  }
  if(state==='roar'){if(target)turn(toward(target.p),dt,4);if(since>1.05){if(u.bluff){goal=hideout(32);plan=0;set('slip')}else set('charge')}return m.roar(Math.min(1,since/1.05))}
  if(state==='smash'||state==='swipe'){
   const heavy=state==='smash',t=since/(heavy?1.05:.85),at=heavy?.48:.43;
   if(t<at&&target)turn(toward(target.p),dt,4);
   if(t>=at&&!landed){landed=true;const q=V(u.p.x+Math.sin(yaw)*1.1,u.p.z+Math.cos(yaw)*1.1);if(heavy){cry('smash',q);dust(q)}if(blow(heavy?84:52,heavy?2.05:2.2,heavy?3:6)){struck=true;if(!heavy)cry('punch',q)}}
   if(t>=1)set('charge');
   return heavy?m.smash(Math.min(1,t)):m.swipe(Math.min(1,t),side)
  }
  if(state==='grab'){
   const part=smooth((since-1.35)/.3);
   if(held&&part>.3)rip();
   if(!held&&!halves&&since<1.35){set('charge');return P}
   if(since>2.15)letGo();
   if(since>2.6)set('charge');
   return m.hold(smooth(since/.5)*(1-smooth((since-2.2)/.4)),part,since)
  }
  if(state==='flee'){
   if(go(goal,9,dt)||since>7){hurtSum=0;goal=4+3*Math.random();set('lurk')}
   return m.run(phase,speed)
  }
  // A bluff ends in the dark. It can come back in earnest.
  if(state==='slip'){if(go(goal,9,dt)||since>8)park();return m.run(phase,speed)}
  if(state==='leave'){if(go(goal,8.5,dt)){remove();}return m.run(phase,speed)}
  return P
 }
 function dust(p){for(let i=0;i<7;i++){const a=i*.9;billow(p.clone().setY(p.y+.1),V(Math.sin(a)*1.6,Math.cos(a)*1.6,.5),'dust',.5,.8,.5)}}
 function park(){parked=true;u.angry=u.bluff=false;m.root.visible=eyes.visible=mark.visible=false;shine=0;set('wait');const i=units.indexOf(u);if(i>=0)units.splice(i,1)}
 function remove(){u.gone=true;m.root.visible=eyes.visible=mark.visible=false;const i=units.indexOf(u);if(i>=0)units.splice(i,1)}
 u.hurt=(power,source)=>{
  if(u.hp<=0||state==='leave')return;
  power=godMode&&source?godDamage(u,power):power;u.hp-=power;hurtSum+=power;u.flinch=u.lastHit=clock;shotFrom=source;
  if(power>=15)spray(V(u.p.x,u.p.z,u.p.y+1.4),kids,.8,source);
  if(held){grip+=power;if(grip>=(u.silver?620:430)&&since<1.35){drop(20);cry('beastgrunt');set('charge')}}
  if(u.hp<=0){
   u.hp=0;drop(10);letGo();u.settled=true;mark.visible=false;u.selected=false;fallen=P;slide=speed;ending=u.silver?'knees':speed>5&&!endings.used.has('front')?(endings.used.add('front'),'front'):endings();cry('beastroar',u.p,.8);set('dead');return
  }
  if(state==='lurk'&&since>.5){roared=true;set('charge')}
  if(breaks<(u.silver?2:1)&&hurtSum>(struck?.42:.7)*u.max&&['charge','roar','smash','swipe'].includes(state)){breaks++;struck=false;goal=hideout(25);plan=0;cry('beastgrowl');set('flee')}
 };
 Object.assign(u,{
  // Walk somewhere unseen or seen, then stop. Harmless.
  cross(points,pace,then){parked=false;const next=()=>{const p=points.shift();if(!p)return then?.();goal=V(...p);goal.pace=pace;done=next;plan=0;state==='cross'||set('cross')};next()},
  place(x,z){u.p.set(x,heightAt(x,z),z)},
  // From here on it hunts. It joins the unit list, so it can be seen and shot.
  hunt(wait=2.5,bluff=false){parked=false;u.bluff=bluff;if(!units.includes(u))units.push(u);u.angry=true;goal=wait;set('lurk');cry('limb');if(!u.silver)cry('beastgrowl')},
  leave(){letGo();drop();goal=hideout(30);plan=0;set('leave')},
  // Out of the world until it is wanted: not drawn, and nobody can come across it.
  park,
  update(dt,seen){
   if(u.gone||parked)return;
   if(state==='dead'){
    since+=dt;if(since<3.4)m.die(since,ending,fallen);
    // Whatever speed it had carries it on.
    slide=Math.max(0,slide-dt*13);const x=u.p.x+Math.sin(yaw)*slide*dt,z=u.p.z+Math.cos(yaw)*slide*dt;if(slide&&!hit(x,z,.4)){u.p.x=x;u.p.z=z}
    m.ember(1-smooth(since/1.1));eyes.visible=false;m.root.visible=clearFog||m.root.visible&&since<3.4||seen(u);return
   }
   const next=think(dt);if(u.gone)return;
   blend=Math.min(1,blend+dt*7);P=blend<1&&state!=='dead'?m.mix(from,next,smooth(blend)):next;
   const k=1-(clock-u.flinch)/.25;if(k>0&&state!=='grab'){P=m.mix(P,P,0);m.flinch(P,k,side)}
   m.root.rotation.y=yaw;m.apply(P);
   shine+=clamp((u.angry?1:0)-shine,-dt*2,dt*2);m.ember(shine);
   if(held){const c=carry();held.root.quaternion.setFromUnitVectors(Y,c.axis);held.p.copy(c.mid).addScaledVector(c.axis,-.98);
    const w=Math.sin(clock*17),b=held.bones;b['thigh.L'].rotation.x+=w*.09;b['thigh.R'].rotation.x-=w*.09;b['upper_arm.L'].rotation.z+=w*.08;b['upper_arm.R'].rotation.z+=w*.08}
   if(halves){const c=carry(),part=smooth((since-1.35)/.3);for(const h of halves)h.e.m.position.copy(c.mid).add(h.off).addScaledVector(c.axis,h.s*.42*part)}
   // Out of sight there are only the eyes.
   if(seen(u,state==='cross'?27:0))spotted=clock;
   m.root.visible=clearFog||clock-spotted<.12;
   eyes.visible=shine>.3&&!m.root.visible&&Math.sin(clock*.9+u.seed)>-.96;
   if(eyes.visible){m.root.updateMatrixWorld(true);m.head.localToWorld(eyes.position.set(0,.16,.2));eyes.rotation.y=yaw}
   mark.position.copy(u.p);mark.position.y+=.05
  }
 });
 Object.defineProperties(u,{state:{get:()=>state},parked:{get:()=>parked},spotted:{get:()=>spotted},held:{get:()=>held}});
 beasts.push(u);return u
}
function huntMission(){
 const start=[0,64],one=[-27,45],two=[18,27],camp=[-37,-10],lodge=[37,-20],porch=[37,-15.2],hill=[-2,-58],lost=[56,6];
 // The way from the second marker to the camp, on foot and barefoot.
 const trail=[[19.5,25],[27,16],[25,5],[17,-2],[7,-4],[-3,1],[-13,-2],[-22,-7],[-31,-9]];
 const clues=[
  {p:[26.8,14],text:'Look at this. Barefoot, and longer than my forearm.'},
  {p:[22.4,1.6],text:'That pine is as thick as my leg. Something snapped it at head height.'},
  {p:[7.6,-4.4],text:'Boughs, all bent into a ring. That’s a bed. It’s still warm.'},
  {p:[-6.4,.4],text:'Somebody stacked these logs. You would need a crane.'},
  {p:[-22.6,-7],text:'That is Sergeant Boone’s cap. The marker is still tied to it.'}
 ];
 const opens=[[...start,8],[...one,4.6],[...two,5],[...camp,7.8],[...lodge,8.4],[...hill,10],[...lost,3.8],[-52,14,2.6]];
 const routes=[routeLine([[2,98],[1,82],[0,72],[...start],[-10,55],[...one],[-22,36],[-4,30],[...two]],2.6,'dirt'),
  routeLine([[...camp],[-27,-19],[-10,-25],[8,-21],[24,-13],[...porch]],2.4,'dirt'),
  routeLine([[...porch],[45,-15],[46,-27],[34,-39],[16,-47],[...hill],[4,-69],[7,-86],[4,-108]],2.8,'dirt')];
 const later=[],pings=[],watchers=[],beams=[];
 let stage=0,at=0,hearth,lamp,glow,mist=[],fire,signal=0,lit=0,first,pair=[],stalker,old,extra=[],hush=false,sergeant,boone,stash=[],rescued=false,found=0,ended0=0,zone,nag=0,talked=false,met=0,siege=0,siege2=0,bluffed=false,paced=0,fright=null,stones=[],won=0,embers=0,intro=false;
 // Lines and noises that a quick squad has already left behind stay unsaid.
 const after=(s,fn)=>later.push({at:clock+s,fn,stage}),next=n=>{stage=n;at=clock};
 const voice=role=>team().find(u=>u.role===role)||team().find(u=>u!==ridge.hero)||ridge.hero;
 const lead=()=>ridge.hero,center=()=>{const s=team();return s.reduce((p,u)=>p.add(u.p),V(0,0)).divideScalar(Math.max(1,s.length))};
 const compass=p=>{const c=center(),a=Math.atan2(p.x-c.x,-(p.z-c.z));return ['north','north-east','east','south-east','south','south-west','west','north-west'][(Math.round(a/(Math.PI/4))+8)%8]};
 // Every sound in the woods has a direction. The caption and the pin say so for anyone playing without sound.
 function hear(kind,x,z,label){const p=V(x,z);report(kind,p,'',1.5);pings.push({x,z,label,until:clock+4});return p}
 function knock(x,z,n=3){
  for(let i=0;i<n;i++)after(i*.62+.03*(i%2),()=>report('knock',V(x,z),'',1.6));
  after(0,()=>{const p=V(x,z);pings.push({x,z,label:'KNOCKING',until:clock+4.5});say(Array(n).fill('Knock.').join(' ')+' Wood on wood, to the '+compass(p)+'.')})
 }
 const whoop=(x,z)=>{const p=hear('whoop',x,z,'WHOOP');say('A rising whoop, to the '+compass(p)+'.')};
 // Something runs past. The squad stops dead. Most of them follow it with their lights, the others
 // look everywhere else, and anybody can lose his nerve and check behind him.
 function scare(beast,time){
  fright={beast,until:clock+time,who:new Map()};
  for(const [i,u] of team().entries()){
   if(u.actor||u.focus||u.toss)continue;
   const w={next:clock+.12+.5*Math.random(),scans:i%3===2,path:null,yaw:u.root.rotation.y};
   if(u.path.length&&!running.length){w.path=u.path;u.path=[]}
   fright.who.set(u,w)
  }
 }
 function calm(){
  if(!fright)return;
  for(const [u,w] of fright.who){u.turnTo=null;if(w.path&&alive(u)&&!u.path.length&&!u.focus)u.path=w.path}
  fright=null
 }
 function shiver(){
  if(!fright)return;if(clock>fright.until)return calm();
  const b=fright.beast,show=clock-b.spotted<.5;
  for(const [u,w] of fright.who){
   // A new order, or something to shoot at, gets him moving again.
   if(!alive(u)||u.actor||u.path.length||u.focus||u.aware||u.stationJob){u.turnTo=null;fright.who.delete(u);continue}
   const to=Math.atan2(b.p.x-u.p.x,b.p.z-u.p.z);
   if(clock>=w.next){
    const look=!w.scans&&show?Math.random()<.86:Math.random()<.3;w.on=look;
    w.yaw=look?to:to+(Math.random()<.5?-1:1)*(.7+2.1*Math.random());w.next=clock+(look?.9+.9*Math.random():.32+.45*Math.random())
   }
   u.turnTo=(w.on?to:w.yaw)-.59
  }
 }
 // Stones come out of the dark in a high arc. They are meant to frighten, and hurt if they land.
 function stone(from,to,roof){
  const m=new T.Mesh(rock,new T.MeshStandardMaterial({color:kids?0x7a5230:0x77766f,roughness:1}));m.scale.setScalar(kids?.26:.34+.16*Math.random());m.castShadow=true;fogObject(m);scene.add(m);
  stones.push({m,a:from.clone().setY(2),b:to.clone().setY(roof?3:.12),t:0,T:1+.03*D(from,to),roof})
 }
 function pelt(n,around,roof){
  const c=around||center();
  for(let i=0;i<n;i++)after(.4+i*.8+.4*Math.random(),()=>{
   const a=Math.random()*6.283,from=V(c.x+22*Math.sin(a),c.z+22*Math.cos(a)),v=team()[Math.floor(Math.random()*team().length)];
   const near=v.p.clone().add(V((Math.random()-.5)*3.4,(Math.random()-.5)*3.4));stone(from,roof&&i%2===0?V(lodge[0]+4*(Math.random()-.5),lodge[1]+2*(Math.random()-.5)):near,roof&&i%2===0)
  })
 }
 function fly(dt){
  for(let i=stones.length-1;i>=0;i--){
   const s=stones[i];if(s.done){if(clock>s.done){scene.remove(s.m);s.m.material.dispose();stones.splice(i,1)}continue}
   s.t=Math.min(1,s.t+dt/s.T);s.m.position.lerpVectors(s.a,s.b,s.t);s.m.position.y+=4*s.t*(1-s.t)*5.5;s.m.rotation.set(clock*7,clock*5,0);
   if(s.t<1)continue;
   s.done=clock+25;report(s.roof?'knock':'smash',s.b,'',s.roof?1.3:.4);
   if(!s.roof){for(let k=0;k<4;k++)billow(s.b.clone(),V(Math.sin(k*1.6),Math.cos(k*1.6),.4),'dust',.3,.6,.4);
    for(const v of team())if(!v.actor&&!kids&&D(v.p,s.b)<.62)damage(v,14,s.a,false,false,v.p.clone().add(V(0,0,1.3)))}
   else s.done=clock
  }
 }
 // It keeps level with the squad behind the trees, on the side where it will be seen the least.
 function pace(beast,from,to,time,line){
  beast.place(...from);beast.cross([to],6.4,()=>beast.park());after(.5,()=>{report('limb',beast.p,'',1.2);scare(beast,time)});
  if(line)after(1.3,()=>{const u=team().filter(u=>u!==ridge.hero).sort((a,b)=>D(a.p,beast.p)-D(b.p,beast.p))[0]||ridge.hero;speak(u,line,3)})
 }
 const reached=(p,r)=>team().find(u=>D(u.p,V(...p))<r);
 const snapped=(x,z,yaw,h=1.7)=>{
  const g=site(x,z),s=sculpt(Math.round(x*7+z));g.rotation.y=yaw;
  s.rod(0,h/2,0,.34,h,0x5a4633);for(let i=0;i<7;i++){const a=i*.9;s.bar([.11*Math.sin(a),h-.05,.11*Math.cos(a)],[.13*Math.sin(a),h+.12+.3*s.roll(),.13*Math.cos(a)],.06,0xc9a472)}
  // The top half hangs on by a strip of bark.
  s.bar([0,h+.05,.05],[.5,.24,3.6],.27,0x54422f);s.bar([.5,.24,3.6],[.62,.16,5.4],.17,0x54422f);
  for(let i=0;i<16;i++){const k=i/15,z0=1.6+3.7*k,x0=.25+.36*k,a=i*2.4;s.bar([x0,.75-.55*k,z0],[x0+Math.sin(a)*(1.1-.6*k),.3+.5*s.roll(),z0+.5],.07,[0x24382a,0x2d4430,0x1d3024][i%3])}
  s.mesh(g);blocks.push({x,z,w:.5,d:.5,h});return g
 };
 // Trunks propped against each other by something with hands.
 const lattice=(x,z,yaw)=>{
  const g=site(x,z),s=sculpt(9);g.rotation.y=yaw;
  for(const [a,b] of [[[-2.1,0,-.3],[1.5,3.7,.3]],[[2.1,0,.4],[-1.4,3.9,-.2]],[[-.3,0,1.9],[.1,3.2,-.5]],[[.4,0,-2],[0,3.3,.3]],[[-1.6,1.5,0],[1.7,1.6,.1]]])s.bar(a,b,.2,[0x5b4734,0x4c3b2b,0x66503a][Math.floor(s.roll()*3)]);
  s.mesh(g);for(const q of [-1,1])blocks.push({x:x+q*1.9*Math.cos(yaw),z:z-q*1.9*Math.sin(yaw),w:.5,d:.5,h:1})
 };
 const stake=(x,z,n,up)=>{
  const g=site(x,z),s=sculpt(3);
  if(up){s.box(0,.6,0,.09,1.2,.09,0xb98a55);s.box(0,1.16,0,.34,.26,.05,0xf2ead2);const l=new T.Mesh(ball,new T.MeshBasicMaterial({color:0x7dff8a}));l.scale.set(.1,.24,.1);l.position.set(0,1.42,0);g.add(l);signBoard(g,String(n),0,.03,1.16,.3,'#b5432c')}
  else{s.box(0,.1,0,.09,.2,.09,0xb98a55);s.box(.5,.05,.3,.09,.08,1.1,0xb98a55,0,.9)}
  s.mesh(g)
 };
 const tent=(x,z,yaw,down)=>{
  const g=site(x,z),s=sculpt(5+Math.round(x)),c=0x59613f,h=down?.36:1.5;g.rotation.y=yaw;
  const P=(a,b,d)=>new T.Vector3(a,b,d);
  for(const q of [-1,1])for(let i=0;i<4;i++){const z0=-1.5+i*.75,z1=z0+.75,y=k=>h*(down?.55+.45*Math.sin(k*3.1+q):1),a=[P(q*1.15,.02,z0),P(q*1.15,.02,z1),P(down?.25*q:0,y(z1),z1),P(down?.25*q:0,y(z0),z0)];if(q<0)a.reverse();s.quad(...a,i%2?c:0x515a3a);s.quad(...a.reverse(),0x3b422b)}
  if(!down)s.bar([0,0,1.5],[0,1.55,1.5],.05,0x8b7b5a);
  s.mesh(g);if(!down)blocks.push({x,z,w:2,d:2.8,h:1.4})
 };
 function pines(){
  // Close timber everywhere except the trail and the clearings. A gap of two metres lets a squad through.
  const roll=sceneryRandom(58),put=[],wide=2*fieldLimit-4;
  // Two loose rows in front of the first run-by, so it comes and goes between the trunks.
  for(const [x,z] of [[-15,18.6],[-10.6,20.4],[-6.6,18],[-2.6,20],[1.4,18.2],[5.2,20.2],[9,18],[13,20],[17,18.2],[30.8,18.6],[34.8,20.4],[39,18.4],[-11,10],[-3,9.4],[4.6,10.2],[12.6,9.2],[33.4,10]]){put.push([x,z]);fieldProp('tree',x,z)}
  for(let i=0;i<7000&&put.length<500;i++){
   const x=(roll()-.5)*wide,z=(roll()-.5)*wide;
   if(opens.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||nearRoute(routes,x,z)<1.5||z>12&&z<16.4&&x>-36&&x<48||put.some(([a,b])=>Math.hypot(x-a,z-b)<4.1)||trail.some(([a,b])=>Math.hypot(x-a,z-b)<1.7)||clues.some(({p:[a,b]})=>Math.hypot(x-a,z-b)<3.2)||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<2.2))continue;
   put.push([x,z]);fieldProp('tree',x,z)
  }
 }
 function prints(list,faint,gap){
  onGround(()=>{
   const path=new T.CatmullRomCurve3(list.map(([a,b])=>V(a,b))),n=Math.floor(path.getLength()/1.5);
   for(let i=0;i<=n;i++){
    // Needles hide most of the line. What is left comes in runs of three or four.
    if(i%gap>3)continue;
    const p=path.getPoint(i/n),d=path.getTangent(i/n),s=i%2?1:-1;
    dc.save();dc.globalAlpha=faint;dc.translate(p.x+d.z*s*.22,p.z-d.x*s*.22);dc.rotate(Math.atan2(-d.x,d.z)+s*-.12);dc.scale(.8,.8);bigPrint(dc,s);dc.restore()
   }
  })
 }
 function light(){
  // Moonlight from the north-west, and not much of it.
  sun.color.setHex(0x7fa4ff);sun.intensity=.5;
  const sky=scene.children.find(o=>o.isHemisphereLight);sky.color.setHex(0x4a68b4);sky.groundColor?.setHex(0x1a2030);sky.intensity=.42;
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  // Bright at the lens, soft at both sides and gone at the far end.
  g.filter='blur(7px)';
  for(let i=0;i<14;i++){const w=12+i*7,l=g.createLinearGradient(0,244,0,8);if(l?.addColorStop)for(const [t,k] of [[0,'#fff0c838'],[.3,'#ffe9bc22'],[.7,'#ffe2a80e'],[1,'#ffe0a000']])l.addColorStop(t,k);g.fillStyle=l;g.beginPath();g.moveTo(125,246);g.lineTo(131,246);g.lineTo(128+w,8);g.lineTo(128-w,8);g.fill()}
  light.beam=new T.CanvasTexture(c);
  const f=document.createElement('canvas');f.width=f.height=128;const h=f.getContext('2d'),q=h.createRadialGradient(64,64,2,64,64,63);
  if(q?.addColorStop)for(const [t,k] of [[0,'#b9c8dc60'],[.5,'#a8bad430'],[1,'#a0b4d000']])q.addColorStop(t,k);
  h.fillStyle=q;h.fillRect(0,0,128,128);const map=new T.CanvasTexture(f);
  for(let i=0;i<26;i++){
   const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.5}));m.rotation.x=-Math.PI/2;m.scale.set(17+i%5*3,11+i%4*2,1);
   m.position.set(((i*37%97)-48)*fieldLimit/50,.5+i%3*.35,((i*61%95)-47)*fieldLimit/50);m.renderOrder=2;scene.add(m);mist.push(m)
  }
  lamp=new T.PointLight(0xffa050,1.5,13,1.6);lamp.position.set(start[0]-3.4,1.2,start[1]+.5);scene.add(lamp)
 }
 const campfire=(x,z,big)=>{
  const g=site(x,z),s=sculpt(21),n=big?9:5;
  for(let i=0;i<n;i++){const a=i*6.283/n,r=big?1.15:.42;s.bar([r*Math.sin(a),.08,r*Math.cos(a)],[.12*Math.sin(a+.4),big?1.7:.4,.12*Math.cos(a+.4)],big?.2:.1,i%2?0x5b4633:0x493728)}
  if(!big)for(let i=0;i<9;i++)s.box(.62*Math.sin(i*.7),.08,.62*Math.cos(i*.7),.2,.16,.18,0x77736b,0,i);
  s.mesh(g);if(big)blocks.push({x,z,w:1.6,d:1.6,h:1.2});return g
 };
 function build(){
  light();
  fieldProp('van',start[0]+4.4,start[1]+3,1);fieldProp('pickup',start[0]-6.4,start[1]+4,0);
  hearth=campfire(start[0]-3.4,start[1]+.5);
  fieldProp('crate',start[0]+4.6,start[1]-3);tent(start[0]-7,start[1]-2.4,1.1);
  stake(...one,1,true);stake(...two,2,false);
  prints([[34,40],[27,34],[20,30],[19.5,25]],.6,9);prints(trail,.95,7);prints([[-30,-16],[-14,-20],[2,-16],[20,-20],[30,-28],[20,-44],[4,-52]],.55,8);
  snapped(24.6,-1.6,-2.2,1.75);snapped(-11,4,2.4,1.5);snapped(-42.4,-3,.6,1.6);snapped(-4,-30,1.9,1.8);snapped(27,-46,.4,1.7);snapped(48,-20,2.7,1.6);
  lattice(-6.2,-3.4,.4);lattice(-46,-24,1.2);lattice(12,-38,2);
  // A bed of boughs, trodden into a ring.
  const nest=site(clues[2].p[0]-.4,clues[2].p[1]-2.6),b=sculpt(12);
  for(let i=0;i<70;i++){const a=i*2.4,r=1.05+.6*b.roll();b.bar([r*Math.sin(a),.08+.28*b.roll(),r*Math.cos(a)],[(r+.1)*Math.sin(a+.8),.1+.34*b.roll(),(r+.1)*Math.cos(a+.8)],.07,[0x24382a,0x35502f,0x4b3b27][i%3])}
  for(let i=0;i<26;i++){const a=i*2.4,r=.95*Math.sqrt(i/26);b.box(r*Math.sin(a),.05,r*Math.cos(a),.5,.05,.12,[0x4a4a2c,0x5b4b2e][i%2],0,a)}
  b.mesh(nest);
  // The trapper's cabin. The door is barred from the inside and the windows are boarded over.
  const hut=site(...lodge,7,5,2.9),h=sculpt(41);
  h.window=(x,y,z,w,t,face)=>{
   const c=Math.cos(face),n=Math.sin(face),put=(u,v,o,a,b,d,col,roll=0)=>h.box(x+u*c+o*n,y+v,z-u*n+o*c,a,b,d,col,roll*n,face,roll*c);
   put(0,0,.03,w+.16,t+.16,.07,0x4b3a28);put(0,0,.06,w,t,.05,0x0d0c0b);for(let i=0;i<3;i++)put(.05*(i-1),(i-1)*t*.36,.11,w+.42,.19,.05,[0x8b7350,0x7a6446,0x97805c][i],[.1,-.13,.06][i])
  };// Nobody has kept flowers here for years.
  const geo=h.geo;h.geo=(shape,...r)=>shape===leaf||shape===rock?h:geo.call(h,shape,...r);buildingShell(h,7,5,0x5a4632,0x3b3a34,'house',4);h.geo=geo;
  h.box(0,1.1,2.62,1.3,.16,.08,0x7a6446,0,0,.12);h.mesh(hut);
  fieldProp('crate',lodge[0]-4.6,lodge[1]+1.4);fieldProp('drum',lodge[0]+4.4,lodge[1]+2);
  glow=new T.PointLight(0xffb060,1.1,10,1.7);glow.position.set(porch[0],2,porch[1]);scene.add(glow);
  // The instructors' camp. It was tidy this afternoon.
  tent(camp[0]-4.4,camp[1]-2.4,.7,true);tent(camp[0]+1.4,camp[1]-4.6,-.5,true);tent(camp[0]-3.6,camp[1]+3.6,1.9);
  fieldProp('wreck',camp[0]+4.6,camp[1]+1.6,1);fieldProp('drum',camp[0]+1.8,camp[1]+4.4);fieldProp('crate',camp[0]-1.2,camp[1]-5.8);
  const mess=site(...camp),s=sculpt(33);
  for(let i=0;i<34;i++){const a=i*2.4,r=1+3.6*s.roll();s.box(r*Math.sin(a),.03+.03*s.roll(),r*Math.cos(a),.1+.3*s.roll(),.05,.08+.2*s.roll(),[0xe6dcb8,0x59613f,0x8a5a38,0xb9b2a0,0x2f3630][i%5],.3*s.roll(),a,.3*s.roll())}
  s.box(.8,.2,.4,.5,.34,.3,0x4a553a,.3,.6,.9);s.bar([.9,.3,.5],[2,.1,1.4],.03,0x20241d);s.mesh(mess);campfire(camp[0]+.2,camp[1]-.8);
  onGround(()=>{
   for(let i=0;i<5;i++){dc.strokeStyle='#2a1d1230';dc.lineWidth=.5-.06*i;dc.beginPath();dc.moveTo(camp[0]-1+i*.1,camp[1]-1);dc.quadraticCurveTo(camp[0]-4,camp[1]-6,camp[0]-9+i*.1,camp[1]-9);dc.stroke()}
   if(!kids)for(const [x,z,r] of [[camp[0]-.8,camp[1]-1.2,.8],[camp[0]-2.4,camp[1]-3.4,.6],[camp[0]-5.6,camp[1]-7,.45],[clues[4].p[0],clues[4].p[1]-.3,.3]])for(let i=0;i<9;i++){dc.fillStyle='#4a0d0d50';dc.beginPath();dc.ellipse(x+r*Math.sin(i*2.1)*.7,z+r*Math.cos(i*3.3)*.7,r*(.3+.05*i),r*(.2+.04*i),i,0,7);dc.fill()}
  });
  const cap=site(...clues[4].p),k=sculpt(4);k.rod(0,.07,0,.24,.12,0x5b6a3c);k.box(0,.03,.17,.2,.02,.14,0x4d5a33);k.box(.3,.03,0,.5,.05,.07,0xb98a55,0,.5);k.mesh(cap);
  fire=campfire(...hill,true);fieldProp('drum',hill[0]+2.8,hill[1]+1.4);
  for(const [x,z,w,d,h] of [[lost[0]+2.4,lost[1]-1,3.2,6,2.8],[-62,-34,6,8,3],[58,36,6,7,3.2],[-58,30,5,6,2.6],[60,-40,5,4,2.2],[-44,-52,6,4,2.4],[34,56,7,5,3],[-34,64,6,5,2.6],[-60,-2,5,7,2.8]])outcrop(x,z,w,d,h,0x5d6067);
  for(const [x,z] of [[hill[0]-5.6,hill[1]+2],[hill[0]+5.4,hill[1]-2.4],[hill[0]+1,hill[1]+6],[-12,38],[8,33],[31,-5],[-46,-1],[20,-24],[-16,-31],[27,-36],[-22,54],[44,-33]])fieldProp('rock',x,z);
  stash=[medicalSupplies(-52,14),medicalSupplies(camp[0]-6.8,camp[1]+1),medicalSupplies(lodge[0]-3,lodge[1]+3.7)];
  pines();
  // Built now, because a coat takes a moment to grow.
  const far=6-fieldLimit;first=beastUnit(far,far);pair=[beastUnit(far,far,{hp:2900}),beastUnit(far,far,{hp:2900})];stalker=beastUnit(far,far,{hp:3300});old=beastUnit(far,far,{silver:true,hp:6000,name:'old one'});
  if(onHard())extra=[beastUnit(far,far)];
  for(let i=0;i<7;i++){const e=eyeShine();watchers.push({e,x:0,z:0,off:i*1.7})}
 }
 function deploy(){
  const [x,z]=start;burnOut(hearth,V(x-3.4,z+.5,.25),1200);
  fieldUnit('commander',x,z-2.5);fieldUnit('scout',x-2,z-4);fieldUnit('rifle',x+1.6,z-4);fieldUnit('rifle',x-3.4,z-2);
  fieldUnit('gunner',x+3,z-2.4);fieldUnit('medic',x,z-.6);fieldUnit('rifle',x-1.7,z-.8);fieldUnit('rifle',x+1.8,z-.7);
  for(const u of units)if(!u.enemy)torch(u)
 }
 function torch(u){
  const m=new T.Mesh(new T.PlaneGeometry(7.6,9.4),new T.MeshBasicMaterial({map:light.beam,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.13}));
  m.geometry.rotateX(-Math.PI/2);m.geometry.rotateY(Math.PI);m.geometry.translate(0,0,4.9);m.renderOrder=1;scene.add(m);beams.push({u,m,yaw:0})
 }
 // A shape on the move shows farther off than the ground it runs over.
 const seen=(u,far=0)=>team().some(f=>canSee(f,u.p,null)||D(f.p,u.p)<far&&sightline(sight(f),u.p,.01));
 // Lights, mist and anything on legs. It goes on through the report, so nothing freezes in mid stride.
 function life(dt){
  for(const m of mist){m.position.x+=dt*.35;if(m.position.x>fieldLimit+4)m.position.x=-fieldLimit-4}
  lamp.intensity=(lit?2.6:1.5)*(.86+.1*Math.sin(clock*9)+.08*Math.sin(clock*23.7));
  for(const b of beams){
   const u=b.u;b.m.visible=alive(u)&&!u.beheld&&u.root.visible;if(!b.m.visible)continue;
   const want=u.root.rotation.y+(u.path?.length&&u.moving?0:.59);b.yaw+=wrap(want-b.yaw)*Math.min(1,dt*7);
   b.m.position.set(u.p.x,u.p.y+.075,u.p.z);b.m.rotation.y=b.yaw+.03*Math.sin(clock*1.3+u.p.x)
  }
  for(const w of watchers){w.e.visible=!!w.on&&clock>w.on&&Math.sin(clock*.7+w.off*3)>-.93&&!team().some(u=>D(u.p,w.e.position)<9);w.e.position.set(w.x+.1*Math.sin(clock*.4+w.off),1.95+w.off%.4,w.z)}
  glow.intensity=1.1*(.9+.1*Math.sin(clock*7.3));shiver();fly(dt);
  for(const u of beasts)u.update(dt,seen);
  for(let i=units.length-1;i>=0;i--){const v=units[i],s=v.shove;if(!s)continue;if(clock>s.until||!alive(v)){v.shove=null;continue}
   const k=dt/.38,x=v.p.x+s.x*k*.6,z=v.p.z+s.z*k*.6;if(!hit(x,z,.28))v.p.set(x,heightAt(x,z),z)}
 }
 const edge=(p,d,a)=>{for(let i=0;i<24;i++){const t=a+i*.26*(i%2?1:-1),x=inWoods(p.x+Math.sin(t)*d),z=inWoods(p.z+Math.cos(t)*d);if(!hit(x,z,.6)&&!seen({p:V(x,z)}))return [x,z]}return [inWoods(p.x+Math.sin(a)*d),inWoods(p.z+Math.cos(a)*d)]};
 function send(u,from,wait,d=23,bluff){const c=center();calm();u.place(...edge(c,d,from));u.hunt(wait,bluff)}
 const down=u=>u.hp<=0||u.gone;
 function tick(dt){
  life(dt);
  for(let i=later.length-1;i>=0;i--)if(clock>=later[i].at){const [e]=later.splice(i,1);if(e.stage===stage)e.fn()}
  for(let i=pings.length-1;i>=0;i--)if(clock>pings[i].until)pings.splice(i,1);
  for(const s of stash)s();
  const t=clock-at,friends=team();
  if(!intro){intro=true;speak(lead(),'Night navigation. Two markers, then the instructors’ camp for coffee. Lights on, stay together.',6)}
  // Somebody was up on the rocks the whole time.
  if(!rescued&&reached(lost,3.6)){
   rescued=true;boone=fieldUnit('rifle',lost[0]+.6,lost[1]+2.6);boone.hp=Math.round(boone.max*.6);boone.path=route(boone.p,V(...lost));torch(boone);
   speak(boone,kids?'You found me! It wanted to hug everybody.':'It took Harris. It just picked him up. Don’t let it get its hands on you. Shoot until it drops you.',7);sound(680,.05,.3);refresh()
  }
  if(stage===0){
   if(t>9&&!nag){nag=1;knock(46,22,1)}
   if(reached(one,3)){next(1);sound(620,.05,.25);speak(voice('scout'),'Marker one.',2.5);nag=0;after(3,()=>knock(48,8,3));after(7.5,()=>speak(voice('gunner'),'Who chops wood at two in the morning?',4));after(12.5,()=>speak(lead(),'Nobody lives up here. Keep moving.',4))}
  }else if(stage===1){
   if(!talked&&friends.some(u=>D(u.p,V(...two))<13)){
    talked=true;hush=true;
    // It runs past behind the trees, not looking at anybody.
    first.place(46,14);first.cross([[34,13.6],[22,14.6],[10,13.6],[-4,14.6],[-18,13.8],[-34,14.4]],6,()=>first.park());report('limb',V(44,14),'',1.4);
    after(1.6,()=>{scare(first,10.5);speak(friends.find(f=>D(f.p,first.p)<26)||voice('scout'),'Movement! In the trees!',2.4)});
    after(4.4,()=>speak(voice('gunner'),'What is that? What is that?',2.4));after(7,()=>speak(voice('medic'),'Where did it go? I lost it!',2.6));
    after(9.8,()=>speak(lead(),'Watch behind us. That was no deer.',3.4));after(14,()=>whoop(-40,2))
   }
   if(reached(two,2.8)&&!fright){next(2);nag=0;sound(420,.05,.25);speak(voice('scout'),'Marker two is gone. Pulled clean out of the ground. There are tracks, going down into the trees.',6.5);after(7,()=>speak(lead(),'The instructors aren’t answering. Follow the tracks. Stay close.',5))}
  }else if(stage===2){
   if(t>14)hush=false;
   for(const [i,c] of clues.entries())if(!c.found){const u=friends.find(f=>D(f.p,V(...c.p))<4.2);if(u){
    for(const o of clues.slice(0,i+1))o.found=true;found=i+1;speak(u,c.text,5);sound(520,.04,.2);nag=clock;
    if(i===1)after(4.5,()=>knock(-30,-22,2));
    if(i===2){after(5.4,()=>{pelt(5);speak(voice('rifle'),kids?'Hey! Who’s throwing pine cones?':'Rocks! Somebody’s throwing rocks at us!',3.5)});after(11,()=>speak(lead(),'It wants us out of here. Keep moving.',4))}
    if(i===3)after(5,()=>hear('howl',-52,-34,'HOWL'))}break}
   // It walks when they walk.
   if(found>1&&paced<1){paced=1;after(7,()=>{const c=center();pace(first,[c.x+12,c.z+17],[c.x-20,c.z+15],4.6,'Something’s keeping up with us.')})}
   if(found>3&&paced<2){paced=2;after(9,()=>{const c=center();pace(first,[c.x+16,c.z-15],[c.x-22,c.z-13],4.2,'There! It’s on the other side now!')})}
   // Lost the line? The knocking comes from where the tracks go.
   if(clock-Math.max(at,nag||0)>26){nag=clock;const c=clues.find(c=>!c.found),p=c?c.p:camp;knock(...p,2)}
   if(reached(camp,6)){next(3);calm();first.park();hush=true;speak(voice('medic'),kids?'What a mess. Did somebody have a pillow fight?':'The camp’s torn to pieces. There’s blood. Where is everybody?',5);after(5.2,()=>speak(lead(),'This is not the drill. Safeties off. Backs to each other.',4.5));after(9,()=>{report('howl',V(-54,-24),'',1.3);say('Something screams, close by.')});after(11.5,()=>{send(first,-2.4,2.4,21);next(4)})}
  }else if(stage===4){
   if(!down(first))return;
   if(!ended0){ended0=clock;after(3,()=>speak(voice('scout'),kids?'It’s asleep. It’s enormous.':'It’s dead. That is not a bear.',4));after(7.5,()=>{knock(12,-48,3);after(3,()=>knock(-60,8,3))});after(13.5,()=>speak(lead(),'There are more of them. There’s a trapper’s cabin to the east. Walls and a door. Go.',6));after(14,()=>{next(5);ended0=0;hush=false;zone=fieldZone(...porch,2.4)})}
  }else if(stage===5){
   const c=center();
   if(!met&&paced<3&&c.x>-14){paced=3;whoop(-34,-34);after(2.2,()=>whoop(20,-42));after(4,()=>speak(voice('rifle'),'They’re talking to each other.',3.5))}
   if(!met&&paced<4&&c.x>5){paced=4;pace(pair[0],[c.x+20,c.z-14],[c.x-14,c.z-17],5,'Left side! It’s right there!');after(6,()=>pelt(4))}
   if(!met&&reached(porch,2.6)){
    met=clock;scene.remove(zone);sound(300,.05,.2);speak(voice('medic'),'There’s a light on. Hey! Is anybody in there?',3.4);
    after(3.8,()=>{
     // Two of the instructors shut themselves in. They come out armed.
     report('gate',V(...lodge),'',.8);const [x,z]=porch,p=fieldUnit('gunner',x-.8,z-1.4),q=fieldUnit('rifle',x+.9,z-1.4);for(const u of [p,q]){torch(u);u.path=route(u.p,V(u.p.x*2-x,z+1.6))}refresh();
     speak(p,kids?'People! Real people! They’ve been knocking all night.':'You’re people. Thank God. They’ve been on the roof all night.',5);
     after(5.6,()=>speak(q,'Boone ran for the big rocks, east of here. We never heard him again.',5));after(11,()=>{hush=true;say('The woods go quiet.')});
     after(13.5,()=>{siege=clock;pelt(9,V(...lodge),true);speak(p,'Here it comes. Get away from the walls!',3.5)});
     after(20,()=>{send(pair[0],1.3,1.5,22);send(pair[1],-1.7,5,22)});after(21.5,()=>speak(voice('gunner'),'Both sides! They’re all around the cabin!',3))
    })
   }
   if(siege&&clock-siege>12&&pair.every(down)){
    if(!ended0){ended0=clock;after(3,()=>speak(lead(),'We can’t stay here. There’s a survey clearing up north, with a signal pyre. Light it and the truck will come up the back road.',7));after(6,()=>{next(6);ended0=0;hush=false;zone=fieldZone(...hill,2.7)})}
   }
  }else if(stage===6){
   // One comes at them head on, stops, screams and is gone again.
   if(!bluffed&&friends.some(u=>u.p.z<-36&&u.p.x<36)){bluffed=true;hush=true;send(stalker,-1.6,1.2,21,true);after(2,()=>speak(voice('scout'),'Contact! It’s coming straight at us!',2.6));after(9,()=>{if(down(stalker))return;speak(voice('medic'),'Why did it stop? Why did it stop?',3.4)});after(13,()=>knock(-30,-50,2))}
   if(bluffed&&(down(stalker)||stalker.parked)&&reached(hill,2.7)){
    signal+=dt;if(signal>=3){
     next(7);lit=1;scene.remove(zone);ended0=0;for(const [a,b,h] of [[0,0,1.2],[.4,.3,.7],[-.4,.2,.7]])burnOut(fire,V(hill[0]+a,hill[1]+b,h),600);lamp.position.set(hill[0],2.4,hill[1]);lamp.distance=22;
     speak(lead(),'Pyre’s lit. Now we hold this light until the truck gets here.',5);report('blast',V(...hill),'',.25);
     watchers.forEach((w,i)=>{const [x,z]=edge(V(...hill),19+i%3*2,i*.9);w.x=x;w.z=z;w.on=clock+3+i*1.3});
     const [x,z]=hill;after(4,()=>knock(x+19,z-8,3));after(7,()=>knock(x-21,z-10,3));after(10,()=>knock(x+13,z+14,4));after(12.5,()=>speak(voice('medic'),'Eyes. In the trees. All around us.',4));
     after(15,()=>pelt(7));after(19,()=>{if(!down(stalker))send(stalker,2.4,1.5,23)});
     after(24,()=>{for(const u of extra)send(u,1.6,2)})
    }
   }else if(!reached(hill,2.7))signal=Math.max(0,signal-dt)
  }else if(stage===7){
   // The old one waits until the others have had their turn.
   if(!siege2&&clock-at>26&&down(stalker)&&extra.every(down)){
    siege2=1;after(3,()=>{hush=true;say('The knocking stops. So do the crickets.')});
    after(8,()=>{hear('howl',hill[0]-4,4-fieldLimit,'HOWL');after(2.4,()=>{old.place(...edge(V(...hill),24,Math.PI));old.hunt(3);speak(voice('gunner'),'Oh, that one’s big.',3)})})
   }
   if(down(old)){
    if(!won){won=clock;for(const [i,w] of watchers.entries())after(1+i*.45,()=>{w.on=0});after(1.5,()=>speak(lead(),kids?'Everybody all right? Then let’s go home.':'Hold fire. They’re leaving.',4))}
    if(clock-won>6.5){hush=false;fieldWin(kids?'The big ones are asleep':'The woods let you go')}
   }
  }
 }
 function goal(){
  if(stage===0)return 'Lead the squad up the trail to marker one.';
  if(stage===1)return 'Follow the trail to marker two.';
  if(stage===2)return found?'Follow the tracks. They run on '+compass(V(...(clues.find(c=>!c.found)?.p||camp)))+'.':'Marker two was torn out. Find the tracks beside it and follow them.';
  if(stage===3)return 'Search the instructors’ camp.';
  if(stage===4)return ended0?'Listen.':'Something is hunting the squad. Stay together and shoot for as long as you can see it.';
  if(stage===5)return !met?'Reach the trapper’s cabin in the east.':siege&&!pair.every(down)?'They are around the cabin. Watch both sides.':'Listen.';
  if(stage===6)return bluffed&&!down(stalker)&&!stalker.parked?'It is charging. Hold your ground.':signal?'Lighting the pyre. '+Math.ceil(3-signal)+'s.':'Reach the survey clearing in the north and light the signal pyre.';
  return down(old)?'They are leaving.':'Hold the light. Do not let them pull anyone into the dark.'
 }
 function markers(){
  const list=[];
  if(stage===0)list.push([...one,'MARKER 1']);if(stage===1)list.push([...two,'MARKER 2']);
  if(stage===2)for(const c of clues)if(c.found&&c===clues.filter(c=>c.found).at(-1))list.push([...c.p,'TRACKS','#d9c78e']);
  if(stage===3||stage===4&&!ended0)list.push([...camp,'CAMP']);
  if(stage===5&&!met)list.push([...porch,'CABIN']);if(stage===6)list.push([...hill,'SIGNAL PYRE']);
  if(siege&&!rescued)list.push([...lost,'BIG ROCKS','#d9c78e']);
  for(const p of pings)list.push([p.x,p.z,p.label,'#cdd9ee',true]);
  return list
 }
 const tasks=()=>stage===6&&bluffed?[{x:hill[0],z:hill[1],r:2.7,act:'light the pyre',who:()=>true,hold:true}]:[];
 function objectives(){
  return {main:[['Reach the two markers · '+Math.min(2,stage)+'/2',stage>=2],
   stage>=2&&['Follow the tracks to the instructors’ camp',stage>=3],
   stage>=4&&['Survive the attack on the camp',stage>=5||ended0>0&&stage===4],
   stage>=5&&['Hold the trapper’s cabin',stage>=6],
   stage>=6&&['Light the signal pyre in the clearing',stage>=7],
   stage>=7&&['Hold the light until they leave',!!won]],
   optional:[['Find the missing sergeant',rescued],['Bring everybody home',won?!units.some(u=>!u.enemy&&!alive(u)):false,units.some(u=>!u.enemy&&!alive(u))]]}
 }
 return {title:'Bigfoot Hunt',series:'BONUS CONTENT',brief:'A night navigation drill in the high timber, forty miles behind the line. Two markers and a hot drink at the instructors’ camp. The locals told us to camp somewhere else. We asked them why, and they changed the subject.',
  region:'mountains',ground:0x4d5240,stone:0x6b6d70,routes,sight:.62,build,deploy,tick,life,goal,markers,tasks,objectives,
  ambience:[{clip:'night',level:bedLevels.night,reach:9,near:()=>hush?60:0}],
  epilogue(){if(won&&!embers&&clock-won>9.5){embers=1;report('knock',V(hill[0],4-fieldLimit),'',1.4)}},
  // For the walkthrough check.
  probe:()=>({stage,first,pair,stalker,old,rescued,clues,scared:()=>!!fright,spots:{one,two,camp,cabin:porch,hill,lost}})}
}
