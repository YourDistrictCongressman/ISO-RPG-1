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
// Is there a tree between the player and this spot? What the squad can see doesn't come into it.
const timber=[];
function behindTree(p){
 if(!timber.length)timber.push(...blocks.filter(b=>b.kind==='tree'));
 const a=angle+cameraOffset,s=Math.sin(a),c=Math.cos(a);
 return timber.some(b=>{if(b.destroyed)return false;const x=b.x-p.x,z=b.z-p.z,to=x*s+z*c;return to>.3&&to<6.5&&Math.abs(x*c-z*s)<1.35*(1-to/8)})
}
function beastUnit(x,z,{silver=false,hp=2400,name='beast'}={}){
 if(kids)hp*=.6;
 const m=sasquatchModel(x,z,{silver}),eyes=eyeShine(),yaw0=Math.random()*6;
 m.root.traverse(o=>o.isMesh&&fogObject(o));m.root.visible=false;m.root.userData.floor=0;m.root.rotation.y=yaw0;
 const mark=ring(.8,0xff3b22);mark.visible=false;scene.add(mark);
 const model=new T.Object3D(),u={root:m.root,p:m.root.position,model,bones:{head:m.head},circle:mark,enemy:true,actor:true,beast:true,role:'beast',name,hp,max:hp,kneel:0,ammo:0,cd:0,seed:x+z,path:[],lastHit:-9,flinch:-9,silver};
 let state='wait',since=0,phase=0,speed=0,yaw=yaw0,target=null,path=[],plan=0,goal=null,done=null,hurtSum=0,breaks=0,roared=false,side=1,held=null,halves=null,grip=0,ripAfter=0,parked=true,spotted=-9,struck=false,fallen=null,slide=0,ending='back',P=m.base(),from=P,blend=1,landed=false,shine=0,glimpse=0,act=0,rest=0,step=0,torn=false,push=null,pin=null,pinned=0,slams=0,judged=false,bash=0,leapAt=0,off=null,aim=null;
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
  // A shut door holds it up for three blows. After that there is nothing left to shut.
  const door=houseDoors.find(o=>!o.open&&D(o.p,u.p)<2&&passing({p:u.p,path:[...path,to]},o));
  if(door){
   speed=0;turn(toward(door.p),dt,9);const was=bash;bash+=dt;if(Math.floor(bash/.75)!==Math.floor(was/.75)){cry('smash',door.p,1.2);dust(door.p)}
   if(bash>2.3){bash=0;door.locked=false;moveDoor(door,true,u.p);door.until=1e9;cry('beastroar')}
   return false
  }
  const next=path[0]||to,d=D(next,u.p);speed+=clamp(v-speed,-14*dt,9*dt);
  if(D(to,u.p)<(to.through?1:.35)){if(!to.through)speed=0;return true}
  const a=toward(next);turn(a,dt,9);
  const k=Math.min(d,speed*dt),q=V(u.p.x+Math.sin(a)*k,u.p.z+Math.cos(a)*k);
  if(!hit(q.x,q.z,.2)||hit(u.p.x,u.p.z,.2))u.p.set(q.x,heightAt(q.x,q.z),q.z);else plan=0;
  phase+=k/m.stride(Math.max(speed,.4));
  if(Math.floor(phase*2)!==step){step=Math.floor(phase*2);if(speed>3)cry('tread',u.p,state==='cross'||state==='slip'?1.8:1)}
  return false
 }
 // Somewhere the squad can't see, off to one side of where it last came from.
 function hideout(range){
  const c=prey().reduce((p,v)=>p.add(v.p),V(0,0)).divideScalar(Math.max(1,prey().length)),a0=Math.atan2(u.p.x-c.x,u.p.z-c.z);
  for(let i=0;i<18;i++){
   const a=a0+(i%2?1:-1)*(.5+.17*i),x=inWoods(c.x+Math.sin(a)*range),z=inWoods(c.z+Math.cos(a)*range);
   if(!hit(x,z,.6)&&D(u.p,V(x,z))>11&&!prey().some(v=>D(v.p,V(x,z))<range*.6)&&!inTeamSight(prey(),V(x,z)))return V(x,z)
  }
  return V(inWoods(c.x+Math.sin(a0)*range),inWoods(c.z+Math.cos(a0)*range))
 }
 // A blow lands on everyone in front of it and throws them back.
 function blow(power,reach,throwing){
  let any=false;
  for(const v of prey())if(D(v.p,u.p)<reach&&Math.abs(wrap(toward(v.p)-yaw))<1.15){
   any=true;
   damage(v,kids?Math.round(power*.6):power,u.p,false,false,v.p.clone().add(V(0,0,1.1)));
   if(alive(v))knockDown(v,u.p,throwing)
  }
  return any
 }
 function grab(v){
  held=v;grip=0;struck=true;v.actor=true;v.path=[];v.focus=v.slot=null;v.selected=false;v.circle.visible=false;v.beheld=u;ripAfter=clock+(u.silver?7:10);
  // His weapon falls where he stood. It is a copy, because he may live to pick it up.
  if(!kids){const g=v.carbine,copy=g.clone();g.parent.add(copy);v.carbine.visible=false;v.hands?.();v.let={copy,fall:releaseGun(scene,copy,Math.random()<.5?1:-1,v.p.y),at:clock};fogObject(copy)}
  set('grab');cry('beastroar');refresh()
 }
 function carry(){
  m.root.updateMatrixWorld(true);
  const [a,b]=m.fists(),axis=b.clone().sub(a).normalize(),mid=a.add(b).multiplyScalar(.5);
  return {a:mid.clone().addScaledVector(axis,-.5),mid,axis}
 }
 function drop(hurt){
  const v=held;held=null;if(!v)return;
  if(v.let)v.let.fall(9);
  v.actor=false;v.beheld=null;
  const from=v.p.clone(),tilt=v.root.quaternion.clone(),head=Y.clone().applyQuaternion(tilt),free=[1.5,1.9,-1.5,0].map(k=>V(u.p.x+Math.sin(yaw)*k,u.p.z+Math.cos(yaw)*k)).find(p=>!hit(p.x,p.z,.3))||u.p;
  v.root.quaternion.identity();v.root.rotation.set(0,Math.atan2(-head.x,-head.z),0);v.p.set(free.x,heightAt(free.x,free.z),free.z);
  if(hurt&&alive(v))damage(v,hurt,u.p,false,false,v.p.clone().add(V(0,0,1)));
  if(alive(v))knockDown(v,u.p,0,{from,tilt});else rearm(v)
 }
 function rip(){
  const v=held,{mid,axis}=carry();
  // Kid's Mode has bear hugs. The friend gets put down for a nap.
  if(kids||godMode){drop(kids?v.hp+1:1);return}
  held=null;v.beheld=null;v.actor=false;const n=effects.length,fists=m.fists();v.rent=true;
  damage(v,v.hp+1,u.p,true,true);
  halves=effects.slice(n).filter(e=>e.region==='top'||e.region==='legs').map(e=>{const s=e.region==='top'?1:-1;e.held=true;return {e,s,axis:axis.clone(),off:e.m.position.clone().sub(fists[s>0?1:0]),q:e.m.quaternion.clone()}});
  halves.let=v.let;entrails(halves);
  spray(mid,false,1.7,null);spray(mid.clone().addScaledVector(axis,.25),false,1.5,null);cry('rend',mid);
  const near=prey().filter(o=>D(o.p,u.p)<13);for(const o of near)o.startled=clock+.7;
  if(near[0])speak(near[Math.floor(Math.random()*near.length)],['It tore them in half!','Oh God. Oh God.','Shoot it! Shoot it!'][Math.floor(Math.random()*3)],3)
 }
 function letGo(){
  if(halves)for(const {e,s} of halves){e.held=false;const a=yaw+s*1.5;e.v.set(Math.sin(a)*2.4,1.2,Math.cos(a)*2.4)}
  halves=null
 }
 // It beats its chest, prowls around them or backs off, and never the same one twice in a row.
 function linger(){
  if(u.raiding)return withdraw();
  act=(act+1+Math.floor(2*Math.random()))%3;rest=1.5+.7*Math.random();side=Math.random()<.5?1:-1;step=0;set('linger');cry(act===0?'beastroar':act===1?'beastgrowl':'beastgrunt')
 }
 function think(dt){
  since+=dt;
  if(ended&&!['wait','leave','grab','slip'].includes(state))withdraw();
  if(state==='wait'){speed=0;return m.idle(clock+u.seed)}
  // Crossing between the trees, as it does before anybody has made it angry.
  if(state==='cross'){if(go(goal,goal.pace||4.6,dt)){const f=done;set('wait');f?.()}return m.run(phase,speed)}
  if(state==='lurk'){speed=0;if(target=choose())turn(toward(target.p),dt,3);if(since>goal||since>.6&&clock-spotted<.15){roared=false;set('charge')}return m.idle(clock+u.seed)}
  if(state==='charge'){
   if(clock>=plan||!target||!alive(target)||target.actor)target=choose();
   // Everybody is on the ground, or gone. It stands over them until one gets up.
   if(!target){linger();return P}
   if(u.raiding&&(struck||since>9)){withdraw();return P}
   const d=D(target.p,u.p);
   if(!roared&&(d<10&&clear(u.p,target.p,.05)||u.bluff&&d<6)){roared=true;speed=0;set('roar');cry('beastroar');return P}
   // From a few strides out it can leave the ground and come down on somebody. Not on the Commander.
   if(d>3.6&&d<8&&speed>5&&clock>leapAt&&target!==ridge.hero&&!target.tower&&Math.abs(wrap(toward(target.p)-yaw))<.5&&clear(u.p,target.p,.3)){
    leapAt=clock+9+6*Math.random();if(Math.random()<.5){off=u.p.clone();aim=target;cry('beastgrowl');set('leap');return P}
   }
   if(d<1.5){
    speed=0;const frail=target.hp<.45*target.max;
    // Only somebody who is hurt already can be torn in half.
    if(clock>ripAfter&&target.hp<target.max&&target!==ridge.hero&&prey().length>2&&(frail||Math.random()<.6))grab(target);
    else{side=wrap(toward(target.p)-yaw)>0?1:-1;set(Math.random()<.55?'smash':'swipe');cry('beastgrowl')}
    return P
   }
   go(target.p,u.silver?7.4:8.4,dt);return m.run(phase,speed)
  }
  if(state==='roar'){if(target)turn(toward(target.p),dt,4);if(since>1.05){if(u.bluff){goal=hideout(32);plan=0;set('slip')}else set('charge')}return m.roar(Math.min(1,since/1.05))}
  if(state==='smash'||state==='swipe'){
   const heavy=state==='smash',t=since/(heavy?1.05:.85),at=heavy?.48:.43;
   if(t<at&&target)turn(toward(target.p),dt,4);
   if(t>=at&&!landed){landed=true;const q=V(u.p.x+Math.sin(yaw)*1.1,u.p.z+Math.cos(yaw)*1.1);if(heavy){cry('smash',q);dust(q)}if(blow(heavy?84:52,heavy?2.05:2.2,heavy?3:6)){struck=true;landed='hit';if(!heavy)cry('punch',q)}}
   if(t>=1)heavy&&landed==='hit'?linger():set('charge');
   return heavy?m.smash(Math.min(1,t)):m.swipe(Math.min(1,t),side)
  }
  if(state==='leap'){
   const t=Math.min(1,since/1.15),f=clamp((t-.28)/.52,0,1),to=aim.p;
   // It steers until its feet are off the ground, and then he had better move.
   if(t<.28){turn(toward(to),dt,8);const d=D(to,u.p),k=Math.max(0,d-.7)/Math.max(.01,d);goal=V(u.p.x+(to.x-u.p.x)*k,u.p.z+(to.z-u.p.z)*k);off.copy(u.p)}
   else if(!landed){u.p.lerpVectors(off,goal,f);u.p.y=heightAt(u.p.x,u.p.z)+2*4*f*(1-f)}
   if(f===1&&!landed){
    landed=true;struck=true;u.p.y=heightAt(u.p.x,u.p.z);const q=V(u.p.x+Math.sin(yaw)*.8,u.p.z+Math.cos(yaw)*.8);report('smash',q,'',1.4);dust(q);dust(u.p);
    for(const v of prey())if(D(v.p,q)<1.7){
     if(!pin&&v===aim){pin=v;pinned=slams=0;judged=false}
     damage(v,kids?18:32,u.p,false,false,v.p.clone().add(V(0,0,1.1)));if(alive(v))knockDown(v,u.p,v===pin?.25:1.6)
    }
    if(pin?.downed)pin.downed.pin=u;else pin=null
   }
   if(t===1)pin?set('pound'):linger();
   return m.leap(t)
  }
  // On top of him, and at it again, until he is dead or it has been shot enough to think better of it.
  if(state==='pound'){
   // Five blows is enough for anybody, even somebody who can't be killed.
   if(!pin||!alive(pin)||!pin.downed||slams>4){pin=null;linger();return P}
   // Whatever it has taken since the last blow may put it off the next one: a tenth of its health nearly always does.
   if(since>.4&&!judged){judged=true;const put=Math.random()<Math.min(.9,pinned/(.1*u.max));pinned=0;if(put)pinned=u.max}
   if(pinned>.2*u.max){cry('beastgrunt');pin=null;if(u.raiding)withdraw();else{struck=false;goal=hideout(25);plan=0;set('flee')}return P}
   turn(pin.root.rotation.y+Math.PI,dt,6);
   const t=since/1.2,s=V(pin.p.x-.62*Math.sin(pin.root.rotation.y),pin.p.z-.62*Math.cos(pin.root.rotation.y)),step=s.sub(u.p).setY(0);
   // It walks up over him between one blow and the next.
   if(t<.45||since>.8)u.p.addScaledVector(step,Math.min(1,dt*3.5));
   if(t>=.48&&!landed){landed=true;const q=pin.p.clone().add(V(-.8*Math.sin(pin.root.rotation.y),-.8*Math.cos(pin.root.rotation.y)));report('smash',q,'',1.2);dust(q);pin.downed.jolt=clock;damage(pin,kids?20:34,u.p,false,false,q.setY(q.y+.35))}
   if(t>=1){since=0;landed=judged=false;slams++}
   return m.smash(Math.min(1,t))
  }
  // Between one big blow and the next. It can be shot the whole time.
  if(state==='linger'){
   if(!target||!alive(target)||target.actor)target=choose()||team().sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
   if(since>rest){if(prey().length)set('charge');else linger();return P}
   if(!target)return m.idle(clock+u.seed);
   const to=toward(target.p);
   if(act===0){speed=0;turn(to,dt,3);if(Math.floor(since*4)!==step){step=Math.floor(since*4);if(since>.3&&since<rest-.3)cry('punch',u.p,.35)}return m.beat(since/rest,rest)}
   // Round them, or away from them. A tree in the way ends it.
   speed+=clamp((act===1?2.3:1.7)-speed,-14*dt,6*dt);const way=act===1?to+side*1.35:to+Math.PI,x=u.p.x+Math.sin(way)*speed*dt,z=u.p.z+Math.cos(way)*speed*dt;
   turn(act===1?way:to,dt,5);if(hit(x,z,.35))rest=Math.min(rest,since+.15);else u.p.set(x,heightAt(x,z),z);
   phase+=(act===1?1:-1)*speed*dt/m.stride(speed);
   return act===1?m.prowl(phase,speed,wrap(to-yaw)):m.huff(phase,speed,since)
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
  // Behind a trunk with the squad in front of it. The moment anybody lays eyes on it, it is off.
  if(state==='watch'){
   speed=0;if(target=choose())turn(toward(target.p),dt,3);
   if(clock-spotted<.2){if(goal===null)goal=clock+.22;if(clock>goal){u.bolted=clock;cry('limb');withdraw()}}else goal=null;
   return m.idle(clock+u.seed)
  }
  // Rocked back by a blast, down on its fists, then up again.
  if(state==='reel'){
   const t=since/1.15;u.p.x+=0;if(push){const k=Math.max(0,1-since/.5)*dt*3.4,x=u.p.x+push.x*k,z=u.p.z+push.z*k;if(!hit(x,z,.3))u.p.set(x,heightAt(x,z),z)}
   if(t>=1){roared=true;set('charge')}
   return m.flinch(m.smash(.54+.46*smooth((t-.45)/.55)),1.3*(1-smooth(t/.7)),side)
  }
  // Away into the dark, and never gone while somebody is still looking at it. It can come back in earnest.
  if(state==='slip'){if(go(goal,9,dt)||since>8){if(clock-spotted<.8){goal=hideout(36);plan=0;since=0}else park()}return m.run(phase,speed)}
  if(state==='leave'){if(go(goal,8.5,dt)){remove();}return m.run(phase,speed)}
  return P
 }
 function dust(p){for(let i=0;i<7;i++){const a=i*.9;billow(p.clone().setY(p.y+.1),V(Math.sin(a)*1.6,Math.cos(a)*1.6,.5),'dust',.5,.8,.5)}}
 function withdraw(){u.angry=u.bluff=u.raiding=false;struck=false;hurtSum=0;goal=hideout(32);plan=0;set('slip')}
 function park(){parked=true;u.angry=u.bluff=u.raiding=false;m.root.visible=eyes.visible=mark.visible=false;shine=0;set('wait');const i=units.indexOf(u);if(i>=0)units.splice(i,1)}
 function remove(){u.gone=true;m.root.visible=eyes.visible=mark.visible=false;const i=units.indexOf(u);if(i>=0)units.splice(i,1)}
 u.hurt=(power,source,blast)=>{
  if(u.hp<=0||state==='leave')return;
  power=godMode&&source?godDamage(u,power):power;u.hp-=power;hurtSum+=power;pinned+=power;u.flinch=u.lastHit=clock;
  if(power>=15)spray(V(u.p.x,u.p.z,u.p.y+1.4),kids,.8,source);
  if(held){grip+=power;if(grip>=(u.silver?620:430)&&since<1.35){drop(20);cry('beastgrunt');set('charge')}}
  if(u.hp<=0){
   u.hp=0;pin=null;u.p.y=heightAt(u.p.x,u.p.z);drop(10);letGo();u.settled=true;mark.visible=false;u.selected=false;fallen=P;slide=speed;if(blast&&source){
    // Close to it, there is nothing left to fall. Farther off it is thrown.
    if(!kids&&power>=800){m.root.visible=true;m.tear(source,3.8);torn=true;eyes.visible=false}
    push=V(u.p.x-source.x,u.p.z-source.z).normalize();slide=6.4;ending='blown';cry('beastroar',u.p,.8);set('dead');return
   }
   ending=u.silver?'knees':speed>5&&!endings.used.has('front')?(endings.used.add('front'),'front'):endings();cry('beastroar',u.p,.8);set('dead');return
  }
  if(state==='watch')return withdraw();
  if(u.raiding&&hurtSum>.22*u.max&&!['grab','leap','pound'].includes(state)){cry('beastgrowl');return withdraw()}
  if(blast&&power>300&&source&&!['grab','slip','flee','leap'].includes(state)){push=V(u.p.x-source.x,u.p.z-source.z).normalize();cry('beastgrunt');set('reel');return}
  if(state==='lurk'&&since>.5){roared=true;set('charge')}
  if(breaks<(u.silver?2:1)&&hurtSum>(struck?.42:.7)*u.max&&['charge','roar','smash','swipe','linger'].includes(state)){breaks++;struck=false;goal=hideout(25);plan=0;cry('beastgrowl');set('flee')}
 };
 Object.assign(u,{
  // Walk somewhere unseen or seen, then stop. Harmless.
  cross(points,pace,then){parked=false;const next=()=>{const p=points.shift();if(!p)return then?.();goal=V(...p);goal.pace=pace;goal.through=points.length>0;done=next;plan=0;state==='cross'||set('cross')};next()},
  place(x,z){u.p.set(x,heightAt(x,z),z)},
  // From here on it hunts. It joins the unit list, so it can be seen and shot.
  hunt(wait=2.5,bluff=false){parked=false;u.bluff=bluff;if(!units.includes(u))units.push(u);u.angry=true;goal=wait;set('lurk');cry('limb');if(!u.silver)cry('beastgrowl')},
  // Hidden and watching. A raid out of it is one rush: a blow lands, or it takes too much, and it is gone.
  watch(){parked=false;spotted=-9;u.bolted=0;if(!units.includes(u))units.push(u);goal=null;set('watch')},
  raid(){u.raiding=u.angry=true;struck=roared=false;ripAfter=clock+99;hurtSum=0;cry('beastgrowl');set('charge')},
  leave(){letGo();drop();goal=hideout(30);plan=0;set('leave')},
  // Out of the world until it is wanted: not drawn, and nobody can come across it.
  park,withdraw,
  update(dt,seen){
   if(u.gone||parked)return;
   if(state==='dead'){
    if(torn)return;
    since+=dt;if(since<3.4)m.die(since,ending,fallen);
    // Whatever speed it had carries it on.
    slide=Math.max(0,slide-dt*13);const face=push?Math.atan2(-push.x,-push.z):yaw;if(push&&ending==='blown'){yaw+=wrap(face-yaw)*Math.min(1,dt*12);m.root.rotation.y=yaw}
    const way=ending==='blown'?push:{x:Math.sin(yaw),z:Math.cos(yaw)},x=u.p.x+way.x*slide*dt,z=u.p.z+way.z*slide*dt;if(slide&&!hit(x,z,.4)){u.p.x=x;u.p.z=z}
    m.ember(1-smooth(since/1.1));eyes.visible=false;m.root.visible=clearFog||m.root.visible&&since<3.4||seen(u);return
   }
   const next=think(dt);if(u.gone)return;
   blend=Math.min(1,blend+dt*7);P=blend<1&&state!=='dead'?m.mix(from,next,smooth(blend)):next;
   const k=1-(clock-u.flinch)/.25;if(k>0&&state!=='grab'){P=m.mix(P,P,0);m.flinch(P,k,side)}
   m.root.rotation.y=yaw;m.apply(P);
   shine+=clamp((u.angry?1:0)-shine,-dt*2,dt*2);m.ember(shine);
   if(held){
    // Slung between two fists he rolls, and never hangs quite straight.
    const c=carry(),w0=smooth(since/.4),off=V(-c.axis.z,c.axis.x).normalize();c.axis.applyAxisAngle(off,w0*(.1*Math.sin(clock*5.1)+.05*Math.sin(clock*8.3))).applyAxisAngle(Y,w0*.08*Math.sin(clock*3.7));
    held.root.quaternion.setFromUnitVectors(Y,c.axis).multiply(new T.Quaternion().setFromAxisAngle(Y,w0*(.42*Math.sin(clock*3.3)+.12*Math.sin(clock*9.1))));held.p.copy(c.mid).addScaledVector(c.axis,-.98);
    struggle(held,since,c.axis)}
   if(held?.let||halves?.let)(held||halves).let.fall(clock-(held||halves).let.at);
   if(halves){const c=carry(),fists=m.fists(),part=smooth((since-1.35)/.3);for(const h of halves){
    // Each half stays in the fist that has it, turns with the arms and swings down from there, open end lowest.
    const turn=c.axis.clone().multiplyScalar(-h.s).cross(V(0,0,-1)).normalize(),drop=new T.Quaternion().setFromAxisAngle(turn,part*(.62+.2*Math.sin(clock*6.1+h.s))+.3*part*Math.exp(-3*Math.max(0,since-1.6))*Math.sin((since-1.5)*13)).multiply(new T.Quaternion().setFromUnitVectors(h.axis,c.axis));
    h.e.m.quaternion.copy(drop).multiply(h.q);h.e.m.position.copy(h.off).applyQuaternion(drop).add(fists[h.s>0?1:0])
   }}
   // Out of sight there are only the eyes.
   if(seen(u,state==='cross'?27:0))spotted=clock;
   m.root.visible=clearFog||!!insert&&state==='cross'||clock-spotted<.12;
   // Running past or away, it shows for a moment as it breaks from one tree and is lost again before the next.
   if((state==='cross'||state==='slip')&&!clearFog&&!insert){if(behindTree(u.p))glimpse=.28;else{glimpse-=dt;if(glimpse<0)m.root.visible=false}}
   eyes.visible=shine>.3&&!m.root.visible&&Math.sin(clock*.9+u.seed)>-.96;
   if(eyes.visible){m.root.updateMatrixWorld(true);m.head.localToWorld(eyes.position.set(0,.16,.2));eyes.rotation.y=yaw}
   mark.position.copy(u.p);mark.position.y+=.05
  }
 });
 Object.defineProperties(u,{state:{get:()=>state},parked:{get:()=>parked},spotted:{get:()=>spotted},held:{get:()=>held}});
 beasts.push(u);return u
}
// A few loops of gut still join the halves. They stretch, sag and part, then lie wherever the halves do.
const strands=[];
function entrails(halves){
 if(kids||halves.length<2)return;
 const ends=halves.map(({e})=>{const core=e.m.children.find(m=>m.name==='Innards');core?.geometry.computeBoundingSphere();return {m:e.m,at:core?core.geometry.boundingSphere.center:V(0,0)}});
 for(const [i,color] of [0xc65a5c,0xb44650,0xd57a70].entries()){
  const mat=new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.45}),list=Array.from({length:10},()=>{const m=new T.Mesh(sceneryRod,mat);m.castShadow=true;fogObject(m);scene.add(m);return m});
  strands.push({ends,list,mat,i,long:.8+.35*i})
 }
}
function drape(dt){
 for(let k=strands.length-1;k>=0;k--){
  const s=strands[k],[a,b]=s.ends;
  if(!a.m.parent||!b.m.parent){for(const m of s.list)scene.remove(m);s.mat.dispose();strands.splice(k,1);continue}
  a.m.updateMatrixWorld();b.m.updateMatrixWorld();const A=a.m.localToWorld(a.at.clone()),B=b.m.localToWorld(b.at.clone()),far=A.distanceTo(B),n=s.list.length,pts=[];
  if(far>s.long)s.cut=true;
  // They swing with the halves, die down once those lie still, and then stay as they are.
  const spot=A.x+A.y*3+A.z*7+B.x*11+B.y*13+B.z*17;s.still=Math.abs(spot-s.spot)<.004?(s.still||0)+dt:0;s.spot=spot;if(s.still>2)continue;
  const sway=.035*Math.exp(-2.2*s.still)*(1-smooth(s.still-1));
  for(let i=0;i<=n;i++){
   const u=i/n;let p;
   if(!s.cut){p=A.clone().lerp(B,u);p.y-=Math.sin(Math.PI*u)*Math.sqrt(Math.max(.01,s.long*s.long-far*far))*.5}
   // Parted: what is left hangs from either end.
   else{const e=u<.5?A:B,o=u<.5?B:A,v=Math.min(u,1-u)*2,l=s.long*.5*v;p=e.clone().addScaledVector(V(o.x-e.x,o.z-e.z).normalize(),l*.3);p.y-=l*.9}
   p.x+=.02*Math.sin(u*11+s.i*2)+sway*Math.sin(u*11+s.i*2+clock*2.3);p.z+=.02*Math.cos(u*9+s.i*3)+sway*Math.cos(u*9+s.i*3+clock*1.9);p.y=Math.max(p.y,heightAt(p.x,p.z)+.03);pts.push(p)
  }
  s.list.forEach((m,i)=>{const p=pts[i],q=pts[i+1],d=q.clone().sub(p),l=d.length();m.visible=a.m.visible&&!(s.cut&&i===n/2-1||s.cut&&i===n/2);m.position.copy(p).addScaledVector(d,.5);m.scale.set(.05-.006*s.i,l*1.12+.01,.05-.006*s.i);if(l>.001)m.quaternion.setFromUnitVectors(Y,d.divideScalar(l))})
 }
}
function rearm(v){if(v.let){scene.remove(v.let.copy);v.let=null;v.carbine.visible=true;v.hands?.()}}
// Slung overhead: he kicks, beats at the fists and reaches for anything. Then the strain takes him, and
// everything that nobody is holding hangs straight down. `axis` runs from his feet to his head.
function struggle(v,t,axis){
 const b=v.bones,life=1-smooth((t-.95)/.32),out=V(axis.z,-axis.x).normalize(),s=v.seed||0;
 const aim=(bone,child,to,k)=>swivel(bone,new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(child.getWorldPosition(V(0,0)).sub(bone.getWorldPosition(V(0,0))).normalize(),to.normalize()),k));
 v.root.updateMatrixWorld(true);
 for(const [i,side] of ['L','R'].entries()){
  const q=i?-1:1,w=clock*(11+2*i)+s+i*2.1,arm=b['upper_arm.'+side],fore=b['forearm.'+side],hand=b['hand.'+side],k=smooth(t/.25)*.55;
  // One arm claws up at the fist by his neck while the other swings wide, by turns.
  const up=axis.clone().multiplyScalar(.45+.5*Math.sin(w*.5)).addScaledVector(out,q*(.6+.4*Math.sin(w))).add(V(0,0,.5*Math.cos(w*.8))),hang=V(.1*Math.sin(s+i*2),.1*Math.cos(s*1.7+i*3),-1);
  aim(arm,fore,up.multiplyScalar(life).addScaledVector(hang,1.001-life),k);arm.updateMatrixWorld(true);
  const bend=axis.clone().multiplyScalar(.8).addScaledVector(out,-q*.5*Math.sin(w*1.3)).add(V(0,0,.6*Math.sin(w)));
  aim(fore,hand,bend.multiplyScalar(life).addScaledVector(hang,1.001-life),k);
  b['thigh.'+side].rotation.x+=q*life*Math.sin(clock*17)*.09;b['shin.'+side].rotation.x+=life*Math.sin(clock*13+i*2)*.05
 }
 b.head.rotation.x+=((life<.5?-.5:.3*Math.sin(clock*9))-b.head.rotation.x)*.2
}
// Struck by something that weighs four times as much: off his feet and onto his back, a moment to
// find out what happened, and up again. He is nobody's to order, and nobody's prey, until he stands.
// Let go from overhead, `air` is where he starts: he drops the whole way and lands flat on his back.
function knockDown(v,from,far,air){
 if(v.downed||v.tower)return;
 if(v.toss)endThrow(v);
 const away=Math.atan2(v.p.x-from.x,v.p.z-from.z),pose=snapshot(v);restore(v);
 v.actor=true;v.path=[];v.slot=null;v.watch=v.prone=false;v.moving=false;v.kneel=0;
 v.downed={t:0,pose,yaw:v.root.rotation.y,turn:wrap(away+Math.PI-v.root.rotation.y),x:Math.sin(away)*far,z:Math.cos(away)*far,rest:(air?.7:.35)+.4*Math.random()};
 if(air){Object.assign(v.downed,{air,turn:0,land:v.p.clone(),up:v.root.quaternion.clone()});v.p.copy(air.from);v.root.quaternion.copy(air.tilt);blend(v,pose,0)}
 else if(!kids)spray(v.p.clone().add(V(0,0,1.25)),false,1,from)
}
function knocked(v,dt){
 const d=v.downed,down=d.air?.46:.6,up=1.05;d.t+=dt;
 if(d.base)blend(v,d.base,0);
 if(!alive(v)){rearm(v);v.actor=false;v.downed=null;v.root.rotation.set(0,v.root.rotation.y,0);v.p.y=heightAt(v.p.x,v.p.z);return}
 // Held down, he stays down.
 if(d.pin){if(d.pin.hp<=0||!['leap','pound'].includes(d.pin.state))d.pin=null;else d.t=Math.min(d.t,down+.02)}
 const t=d.t,k=t<down?d.air?1:(t/down)**1.3:1-.78*smooth((t-down-d.rest)/up),in0=smooth(t/(d.air?.34:.16));
 // Most of the way back is covered in the air.
 const s=dt/down*Math.max(0,1.7*(1-t/down)),x=v.p.x+d.x*s*.6,z=v.p.z+d.z*s*.6;if(t<down&&!hit(x,z,.28))v.p.set(x,heightAt(x,z),z);
 if(d.air&&!d.landed){
  const f=Math.min(1,t/down);v.root.quaternion.copy(d.air.tilt).slerp(d.up,smooth(f*1.15));v.p.lerpVectors(d.air.from,d.land,f);v.p.y=d.air.from.y+(d.land.y-d.air.from.y)*f*f;
  if(f===1){d.landed=true;v.root.rotation.set(0,d.yaw,0);report('punch',v.p,'',.9);for(let i=0;i<6;i++)billow(v.p.clone().setY(v.p.y+.1),V(Math.sin(i)*1.2,Math.cos(i)*1.2,.35),'dust',.4,.6,.4)}
 }else v.root.rotation.y=d.yaw+d.turn*smooth(t/.22);
 v.mixer.setTime((falls[0][0]+falls[0][1]*k)/30);d.base=snapshot(v);
 blend(v,d.pose,in0);v.model.position.y=d.pose.height*(1-in0);
 if(d.jolt)v.model.position.y+=.09*Math.exp(-9*(clock-d.jolt))*Math.abs(Math.sin(26*(clock-d.jolt)));
 if(k>.33)settleLimbs(v,falls[0][0],k);
 v.circle.position.copy(v.p);v.circle.position.y+=.048;
 if(t>=down+d.rest+up){v.actor=false;v.downed=null;v.mode=null;v.rawHip=null;v.rest.clear();v.startled=clock+.2;rearm(v)}
}
// Sergeant Boone, from the soldier's own parts: no hat, a bandage, three stripes and a grey moustache.
// Everything that makes him look like himself is in here, ready to be put on another body.
function booneKit(u){
 if(!fixedHelmet(u)){indexHelmet(u);u.model.traverse(m=>{if(m.isSkinnedMesh&&m.material.map){m.material=m.material.clone();m.material.map=uncoveredHead(m.material.map)}});removeHelmet(u)}
 const s=sculpt(6),cloth=0xe9e0c8,ash=0x8f8a80,gold=0xe8c05a;
 // The bandage goes round twice, a little crooked, with a stain over one eye and a loose end.
 for(const [y,tilt] of [[.158,.07],[.176,-.05]])s.geo(sceneryRod,0,y,.004,.222,.026,.25,cloth,tilt,0,.05);
 s.box(-.055,.172,.118,.05,.034,.012,kids?0x47b7dd:0x8c2320,-.05,-.42,.05);s.box(.09,.13,-.085,.022,.09,.008,cloth,.2,.6,.25);
 for(const q of [-1,1])s.box(q*.022,.058,.112,.044,.017,.02,ash,0,q*.3,-q*.24);
 s.geo(ball,0,.185,-.008,.205,.13,.235,0x77726a);
 s.mesh(u.bones.head);
 for(const [side,q] of [['L',1],['R',-1]]){const a=sculpt(7);for(let i=0;i<3;i++)for(const k of [-1,1])a.box(q*.067,.1+.026*i,k*.017,.01,.042,.013,gold,k*.85,0,0);a.mesh(u.bones['upper_arm.'+side])}
 fogObject(u.root)
}
// `stage` is how far the mission has come in there, so the scene player goes by another name.
const playScene=o=>stage(o);
function huntMission(){
 const start=[-62,68],one=[12,68],two=[-50,37],three=[18,27],camp=[-37,-10],lodge=[37,-20],porch=[37,-15.2],hill=[-2,-58],lost=[72,44];
 // The way from the third marker to the camp, on foot and barefoot. It keeps well clear of the cabin.
 const trail=[[19.5,25],[15.2,20],[15.4,14.5],[8.6,7.6],[1.5,0],[-9.6,.6],[-16.5,-3],[-22,-7],[-31,-9]];
 const clues=[
  {p:[15.4,15],text:'Look at this. Barefoot, and longer than my forearm.'},
  {p:[8.2,6.6]},
  {p:[1.2,-.6]},
  {p:[-9.4,.2],text:'Whole trees, roots and all, stood up against each other. You’d need heavy equipment to do that.'},
  {p:[-22.6,-7],text:'Our missing marker. And that’s Sergeant Boone’s cap on top of it.'}
 ];
 // On the way to marker one, before anybody has seen anything.
 const omen=[-18.5,73];
 const opens=[[omen[0]+1,omen[1]-2,5.6],[...start,8],[...one,4.6],[...two,4.6],[...three,5],[...camp,7.8],[...lodge,8.4],[...hill,10],[hill[0]-1,hill[1]-10,4.6],[...lost,3.8],[-52,14,2.6],[-9.6,-6.4,3.6],[one[0]+.5,one[1]+5,4.6],[two[0]+.5,two[1]+5,4.6],[three[0],three[1]+4.5,4.6],[-22.6,-2.6,4.2],[-46,-25,4.4],[12,-38,4.4]];
 // Vehicles only ever get as far as the trailhead and the back road. In between nobody has cut or worn more than a footpath.
 const foot=[routeLine([[start[0]+3,start[1]-5],[-48,61],[-30,69],[-10,70],[...one],[4,59],[-14,54],[-34,51],[...two],[-42,29],[-24,35],[-4,30],[...three]],1.2,'trail'),routeLine([[...camp],[-27,-19],[-10,-25],[8,-21],[24,-13],[...porch]],1.2,'trail')];
 for(const r of foot)r.inside=false;
 const routes=[...foot,routeLine([[-60,118],[-61,92],[-62,78],[...start]],2.6,'dirt'),
  routeLine([[...porch],[45,-15],[46,-27],[34,-39],[16,-47],[...hill],[4,-69],[7,-86],[4,-108]],2.8,'dirt')];
 const later=[],pings=[],watchers=[],beams=[];
 let stage=0,at=0,hearth,lamp,glow,mist=[],fire,signal=0,lit=0,first,pair=[],stalker,old,extra=[],hush=false,sergeant,boone,stash=[],rescued=false,found=0,ended0=0,zone,nag=0,hold=0,met=0,siege=0,siege2=0,bluffed=false,paced=0,fright=null,stones=[],capGlint=null,won=0,embers=0,intro=false,prowl=[],prowler=null,prowlAt=0,rushAt=0,rushes=0,whistled=0,scene1=false,marks=[false,false,false],campSeen=false,brewed=0,cabinDone=false,pyreSeen=false,hinted=0,omened=false,teased=0,told=0,lull=0,tale=null,talking=0,truck=null,curtain=null,cabin=null;
 // Every place works whenever the squad gets there. `stage` is only what they are asked to do next.
 function enter(n){next(n);ended0=0;hush=false;scene.remove(zone);zone=fieldZone(...n===5?porch:hill,n===5?2.4:2.7)}
 // Lines and noises that a quick squad has already left behind stay unsaid.
 const after=(s,fn)=>later.push({at:clock+s,fn,stage}),anyway=(s,fn)=>later.push({at:clock+s,fn}),next=n=>{stage=n;at=hinted=clock};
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
   const w={next:clock+.12+.5*Math.random(),scans:i%3===2,path:null,yaw:u.root.rotation.y+.59,gaze:u.root.rotation.y+.59};
   if(u.path.length&&!running.length){w.path=u.path;u.path=[]}
   fright.who.set(u,w)
  }
 }
 function calm(){
  if(!fright)return;
  for(const [u,w] of fright.who){u.turnTo=null;if(w.path&&alive(u)&&!u.path.length&&!u.focus)u.path=w.path}
  fright=null
 }
 function shiver(dt){
  if(!fright)return;if(clock>fright.until)return calm();
  const b=fright.beast,show=clock-b.spotted<.5;
  for(const [u,w] of fright.who){
   // A new order, or something to shoot at, gets him moving again.
   if(!alive(u)||u.actor||u.path.length||u.focus||u.aware||u.stationJob){u.turnTo=null;fright.who.delete(u);continue}
   const to=Math.atan2(b.p.x-u.p.x,b.p.z-u.p.z);
   if(clock>=w.next){
    const look=w.chase||(!w.scans&&show?Math.random()<.86:Math.random()<(w.scans?.35:.75));w.on=look;
    w.yaw=look?to:to+(Math.random()<.5?-1:1)*(.5+1.1*Math.random());w.next=clock+(look?1.6+1.4*Math.random():1.9+1.3*Math.random())
   }
   // Quick to follow it, slow to search the dark: a light swings round and settles.
   const left=wrap((w.on?to:w.yaw)-w.gaze),rate=w.chase||w.on&&show?12:1.9;
   w.gaze+=clamp(left,-dt*Math.min(rate,.15+4*Math.abs(left)),dt*Math.min(rate,.15+4*Math.abs(left)));u.turnTo=w.gaze-.59
  }
 }
 // Two small stones, a few seconds apart. Nobody sees them thrown: each one is only there for its last
 // stride, low, taps the ground beside whoever is outermost, skips once and rolls to a stop. Nothing follows them.
 function tease(){
  const a=Math.random()*6.283;calm();rushAt=Math.max(rushAt,clock+40);
  for(const [i,wait] of [0,2.4].entries())anyway(wait,()=>{
   const d=V(Math.sin(a+i*.7),Math.cos(a+i*.7)),v=team().sort((p,q)=>q.p.dot(d)-p.p.dot(d))[0],m=new T.Mesh(rock,new T.MeshStandardMaterial({color:kids?0x5e432c:0x57503f,roughness:1}));
   m.scale.set(.14,.1,.12);m.position.y=-5;m.castShadow=true;fogObject(m);scene.add(m);
   stones.push({m,at:v.p.clone().addScaledVector(d,1.3),way:V(d.z-.3*d.x,-d.x-.3*d.z),t:0,hit:false})
  })
 }
 function fly(dt){
  for(let i=stones.length-1;i>=0;i--){
   const s=stones[i];s.t+=dt;if(s.t>40){scene.remove(s.m);s.m.material.dispose();stones.splice(i,1);continue}
   if(s.t>1.5)continue;
   const u=s.t-.12,on=clamp(u/1.3,0,1),far=u<0?u*11:1.1*(1-(1-on)**3),q=s.at.clone().addScaledVector(s.way,far);
   q.y=heightAt(q.x,q.z)+.04+(u<0?-u*5:.13*Math.max(0,Math.sin(Math.min(1,u/.24)*Math.PI)));s.m.position.copy(q);s.m.rotation.set(9*far,0,4*far);
   if(u>=0&&!s.hit){s.hit=true;report('knock',q,'',.3);billow(q.clone(),V(0,0,.2),'dust',.12,.3,.3)}
  }
 }
 // It keeps level with the squad behind the trees, on the side where it will be seen the least.
 function pace(beast,from,to,time,line){
  // Of the lines it could take, the one with the most timber in front of it.
  const hidden=o=>{let n=0;for(let i=0;i<=30;i++)n+=behindTree(V(from[0]+(to[0]-from[0])*i/30,from[1]+o+(to[1]-from[1])*i/30));return n},o=[0,1.5,-1.5,3,-3,4.5].sort((a,b)=>hidden(b)-hidden(a))[0];
  beast.place(from[0],from[1]+o);beast.cross([[to[0],to[1]+o]],8.2,()=>beast.withdraw());after(.5,()=>{report('limb',beast.p,'',1.2);scare(beast,time)});
  if(line)after(1.3,()=>{const u=team().filter(u=>u!==ridge.hero).sort((a,b)=>D(a.p,beast.p)-D(b.p,beast.p))[0]||ridge.hero;speak(u,line,3)})
 }
 // The marker they are after: the first one they haven't been to.
 const due=()=>marks.indexOf(false),reached=(p,r)=>team().find(u=>D(u.p,V(...p))<r);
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
  const g=site(x,z),s=sculpt(Math.round(9+x)),bark=[0x5b4734,0x4c3b2b,0x66503a];g.rotation.y=yaw;
  // Whole pines, snapped off or pulled up. Nobody has trimmed them: the boughs are still on.
  const log=(a,b,w,root)=>{
   const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),L=d.length();d.normalize();const u=new T.Vector3(-d.z,0,d.x).normalize(),v=d.clone().cross(u),c=bark[Math.floor(3*s.roll())];
   const at=k=>A.clone().addScaledVector(d,L*k),arr=p=>[p.x,p.y,p.z];
   for(let i=0;i<4;i++)s.bar(arr(at(i/4)),arr(at((i+1)/4+.01)),w*(1-.14*i),c);
   for(let i=0;i<13;i++){
    const k=.2+.78*i/12,t=i*2.4+s.roll(),out=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t)).addScaledVector(d,.35).normalize(),l=(1.75-1.05*k)*(.6+.6*s.roll()),p=at(k);
    if(p.y+out.y*l<.12)out.y=Math.abs(out.y)*.4;
    const e=p.clone().addScaledVector(out,l);s.bar(arr(p),arr(e),.1-.04*k,c);
    // Half of them have lost their needles.
    if(i%2)for(let j=0;j<5;j++){const f=.45+.13*j,q=p.clone().addScaledVector(out,l*f),z=j%2?1:-1;s.bar(arr(q),arr(q.clone().addScaledVector(u,z*.34).addScaledVector(out,.24).add(new T.Vector3(0,-.1,0))),.085,[0x24382a,0x35502f,0x4b4a2b][j%3])}
    else{const q=p.clone().addScaledVector(out,l*.6);s.bar(arr(q),arr(q.clone().addScaledVector(v,.4*(s.roll()-.5)).addScaledVector(out,.3)),.045,c)}
   }
   if(root)for(let i=0;i<9;i++){const t=i*.7,o=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t)),p=at(0);s.bar(arr(p),arr(p.clone().addScaledVector(o,.55+.3*s.roll()).addScaledVector(d,-.15)),.12,0x3a2c20)}
   else for(let i=0;i<6;i++){const t=i*1.05,o=u.clone().multiplyScalar(Math.cos(t)*w*.32).addScaledVector(v,Math.sin(t)*w*.32),p=at(0).add(o);s.bar(arr(p),arr(p.clone().addScaledVector(d,-.2-.25*s.roll())),.08,0xc9a472)}
  };
  log([-3,.2,-.5],[1.9,5.5,.4],.56,true);log([3.1,.15,.6],[-1.7,5.9,-.2],.6);log([-.4,.2,2.9],[.2,5.2,-1.1],.5,true);log([.7,.15,-3],[-.1,5.3,.9],.52);log([-2.6,2.5,.35],[3.5,2.9,.15],.42);
  s.mesh(g);const c=Math.cos(yaw),n=Math.sin(yaw);for(const [a,b] of [[-2.7,-.45],[2.8,.55],[-.35,2.6],[.6,-2.7]])blocks.push({x:x+a*c+b*n,z:z-a*n+b*c,w:.8,d:.8,h:1.2})
 };
 // A control point on a land navigation course: a white post with a red top, its number on a plate, the
 // orange and white flag hung under it, and a punch on a cord to prove you were there.
 const stake=(g,n,y0=0)=>{
  const s=sculpt(3),red=0xd8481e,white=0xe9e4d4,cream=0xf2ead2;
  s.box(0,y0+.72,0,.1,1.44,.1,white);s.box(0,y0+1.36,0,.104,.2,.104,red);s.box(0,y0+1.475,0,.13,.03,.13,0x8f3a1c);s.box(0,y0+.09,0,.108,.18,.108,0x6d5a42);
  s.box(0,y0+1.15,.062,.3,.2,.018,cream);for(const q of [-1,1])s.rod(q*.12,y0+1.15,.074,.016,.01,0x4a4238,Math.PI/2);
  // Three square faces, each split corner to corner.
  const c=[0,1,2].map(i=>[.17*Math.sin(i*2.094+.52),.17*Math.cos(i*2.094+.52)+.2]),P=(p,y)=>new T.Vector3(p[0],y0+y,p[1]);
  for(let i=0;i<3;i++){const a=c[i],b=c[(i+1)%3];for(const f of [0,1]){const t=[[P(a,.98),P(a,.68),P(b,.98)],[P(b,.98),P(a,.68),P(b,.68)]];s.tri(...(f?t[0].reverse():t[0]),cream);s.tri(...(f?t[1].reverse():t[1]),0xf0641e)}}
  s.bar([0,y0+1.02,.05],[0,y0+1.02,.36],.018,0x3a352c);for(const p of c)s.bar([p[0],y0+.98,p[1]],[0,y0+1.02,.2],.008,0x3a352c);
  s.bar([.055,y0+1.03,.03],[.12,y0+.72,.05],.009,0x3a352c);s.box(.125,y0+.69,.05,.035,.07,.03,red);
  s.mesh(g);
  const tag=document.createElement('canvas');tag.width=96;tag.height=64;const q=tag.getContext('2d');q.fillStyle='#f2ead2';q.fillRect(0,0,96,64);q.fillStyle='#d8481e';q.beginPath();q.moveTo(96,0);q.lineTo(96,64);q.lineTo(34,64);q.fill();q.fillStyle='#1d1a15';q.font='bold 46px Arial';q.textAlign='center';q.fillText(n,30,48);
  const map=new T.CanvasTexture(tag);map.encoding=T.sRGBEncoding;const m=new T.Mesh(new T.PlaneGeometry(.27,.18),new T.MeshStandardMaterial({map,roughness:.85}));m.position.set(0,y0+1.15,.073);g.add(m)
 };
 // All that is left where the third one stood: the hole, the earth that came up with it, and a scrap of cord.
 const socket=(x,z)=>{
  const g=site(x,z),s=sculpt(3);s.rod(0,.012,0,.26,.024,0x17110c);
  for(let i=0;i<15;i++){const a=i*2.4,r=.2+.32*s.roll();s.box(r*Math.sin(a),.04,r*Math.cos(a),.09+.12*s.roll(),.08,.1,[0x3d2c1c,0x4c3825][i%2],s.roll(),a,s.roll())}
  s.box(.62,.03,.3,.09,.05,.34,0xe9e4d4,0,.9,.1);s.bar([.3,.03,-.4],[.62,.03,-.2],.012,0xf0641e);s.mesh(g)
 };
 const tent=(x,z,yaw,down)=>{
  const g=site(x,z),s=sculpt(5+Math.round(x)),c=0x59613f,h=down?.36:1.5;g.rotation.y=yaw;
  const P=(a,b,d)=>new T.Vector3(a,b,d);
  // Canvas: every point of a slope, with the ridge sagging between its poles and the sides drawn in.
  const rope=0xb7a67c,wood=0x8b7b5a,n=8,cloth=(q,i,j)=>{
   const z=-1.5+i*3/n,k=j/4,sag=Math.sin(i/n*Math.PI),fold=Math.sin(i*2.3+q+j*1.7);
   return down?P(q*(1.2-.95*k)+.05*fold,.03+(.34*Math.sin(k*1.5)*(.5+.5*Math.sin(z*3.1+q))+.05*fold)*(j?1:.3),z+.06*Math.sin(j*2+q)):
    P(q*(1.15*(1-k)-.1*Math.sin(k*Math.PI)*(.5+sag)),.02+h*k-.07*sag*k,z)
  },both=(a,t)=>{s.quad(...a,t);s.quad(...a.reverse(),0x3b422b)};
  for(const q of [-1,1])for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=[cloth(q,i,j),cloth(q,i+1,j),cloth(q,i+1,j+1),cloth(q,i,j+1)];if(q<0)a.reverse();both(a,j===0?0x464e32:i%4===0?0x525b3a:(i+j)%2?c:0x586140)}
  if(down){
   // Snapped poles and slack ropes under what is left.
   s.bar([-.5,.1,1.2],[.5,.42,.5],.06,wood);s.bar([.3,.05,-1.3],[-.5,.3,-.5],.06,wood);for(const q of [-1,1])s.bar([q*1.2,.03,q],[q*1.7,.02,q*1.5],.02,rope)
  }else{
   s.box(0,.015,0,2.1,.03,2.9,0x4a4636);s.bar([0,h,-1.62],[0,h,1.62],.05,wood);for(const e of [-1,1]){s.bar([0,0,e*1.5],[0,h+.12,e*1.5],.065,wood);s.bar([0,h+.05,e*1.5],[0,.03,e*2.3],.02,rope);s.bar([0,0,e*2.26],[.02,.2,e*2.36],.045,wood)}
   for(const q of [-1,1]){
    for(const z of [-1.4,0,1.4]){s.bar([q*.62,h*.46,z],[q*1.5,.03,z],.018,rope);s.bar([q*1.46,0,z],[q*1.56,.18,z],.045,wood)}
    // The back is laced shut. The front flaps are rolled aside and tied.
    both(q>0?[P(0,.02,-1.49),P(0,h-.05,-1.49),P(1.13,.02,-1.49),P(1.13,.02,-1.49)]:[P(-1.13,.02,-1.49),P(-1.13,.02,-1.49),P(0,h-.05,-1.49),P(0,.02,-1.49)],0x4e5738);
    s.bar([q*.08,h-.14,1.52],[q*1.02,.1,1.52],.11,0x535c3b);for(const k of [.35,.7])s.bar([q*(.08+.94*k)-.05,h-.14-(h-.24)*k-.05,1.52],[q*(.08+.94*k)+.05,h-.14-(h-.24)*k+.05,1.52],.14,rope)
   }
   // A bedroll and a pack inside.
   s.box(-.42,.09,-.1,.6,.1,1.9,0x5b6a5d);s.bar([-.68,.19,-.95],[-.16,.19,-.95],.2,0x87927a);s.box(.45,.2,-.7,.42,.36,.3,0x6b6240);s.box(.45,.4,-.7,.44,.06,.32,0x565036)
  }
  s.mesh(g);if(!down)blocks.push({x,z,w:2,d:2.8,h:1.4})
 };
 function pines(){
  // Close timber everywhere except the trail and the clearings. A gap of two metres lets a squad through.
  const roll=sceneryRandom(58),put=[],wide=2*fieldLimit-4;
  // Two loose rows in front of the first run-by, so it comes and goes between the trunks.
  for(const [x,z] of [[-15,18.6],[-10.6,20.4],[-6.6,18],[-2.6,20],[1.4,18.2],[5.2,20.2],[9,18],[13,20],[17,18.2],[30.8,18.6],[34.8,20.4],[39,18.4],[-11,10],[-3,9.4],[4.6,10.2],[12.6,9.2],[33.4,10]]){put.push([x,z]);fieldProp('tree',x,z)}
  for(let i=0;i<9200&&put.length<650;i++){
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
 // Flattened needles and a few scuffs of bare earth. It comes and goes, and in places there is nothing.
 function footpath(){
  onGround(()=>{
   const roll=sceneryRandom(17);
   for(const r of foot){let k=0;for(let i=1;i<r.list.length;i++){const a=r.list[i-1],b=r.list[i],l=D(a,b),n=Math.max(1,Math.round(l/.3)),yaw=Math.atan2(b.z-a.z,b.x-a.x);
    for(let j=0;j<n;j++,k++){
     const worn=smooth((terrainNoise(k*.045,r.list.length,1,7)-.3)/.35),f=(j+roll())/n,o=.22*Math.sin(k*.09)+(roll()-.5)*.26,x=a.x+(b.x-a.x)*f-Math.sin(yaw)*o,z=a.z+(b.z-a.z)*f+Math.cos(yaw)*o;if(worn<.08)continue;
     dc.globalAlpha=worn*(.34+.24*roll());dc.fillStyle=['#b8a273','#a58f62','#c6b183'][k%3];dc.beginPath();dc.ellipse(x,z,.3+.22*roll(),.13+.09*roll(),yaw+.3*(roll()-.5),0,7);dc.fill();
     if(k%9===0){dc.globalAlpha=worn*.3;dc.fillStyle='#2c2216';dc.beginPath();dc.ellipse(x,z,.13,.05,yaw,0,7);dc.fill()}
    }}}dc.globalAlpha=1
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
  const g=site(x,z),s=sculpt(21),n=big?9:6,ash=0x8b867c,coal=0x1d1916;
  // Split logs leaned together, charred toward the middle, with pale cut ends.
  const log=(a,b,w,bark)=>{const at=t=>a.map((v,i)=>v+(b[i]-v)*t),l=Math.hypot(...a.map((v,i)=>b[i]-v));s.bar(a,at(.62),w,bark);s.bar(at(.6),b,w*.92,coal);s.bar(at(-.02/l),at(.02/l),w*.84,0xc39a63);s.bar(at(.2),at(.23),w*1.07,shadeHex(bark,.7))};
  for(let i=0;i<n;i++){const a=i*6.283/n+.2*s.roll(),r=(big?1.15:.44)*(.92+.16*s.roll());log([r*Math.sin(a),.08,r*Math.cos(a)],[.12*Math.sin(a+.4),(big?1.7:.42)*(.9+.15*s.roll()),.12*Math.cos(a+.4)],(big?.2:.1)*(.85+.3*s.roll()),[0x5b4633,0x493728,0x66503a][i%3])}
  s.turned(0,0,[[.005,big?1.3:.56],[.03,big?.9:.42],[.06,.18],[.062,.001]],(big?0x3a322a:0x4a443c),14);
  for(let i=0;i<(big?34:16);i++){const a=i*2.4,r=(big?.95:.4)*Math.sqrt(s.roll());s.box(r*Math.sin(a),.06,r*Math.cos(a),.05+.07*s.roll(),.04,.05,i%3?coal:ash,s.roll(),a)}
  if(big){
   // Kindling stuffed between the legs and a lower ring of cross logs.
   for(let i=0;i<9;i++){const a=i*6.283/9+.35,b=a+.7;s.bar([.86*Math.sin(a),.34+.1*(i%2),.86*Math.cos(a)],[.86*Math.sin(b),.4-.1*(i%2),.86*Math.cos(b)],.12,i%2?0x66503a:0x54402e)}
   for(let i=0;i<26;i++){const a=i*2.4,r=.25+.4*s.roll();s.bar([r*Math.sin(a),.05,r*Math.cos(a)],[.15*Math.sin(a+1),.5+.5*s.roll(),.15*Math.cos(a+1)],.03,i%2?0x8a6a45:0x75583a)}
  }else for(let i=0;i<10;i++){const a=i*.628+.1*s.roll(),r=.64+.05*s.roll();stone(s,r*Math.sin(a),.07,r*Math.cos(a),.27+.08*s.roll(),.19+.06*s.roll(),.24,i%3?0x77736b:0x66635d)}
  s.mesh(g);if(big)blocks.push({x,z,w:1.6,d:1.6,h:1.2});return g
 };
 function build(){
  light();
  fieldProp('van',start[0]+4.4,start[1]+3,1);fieldProp('pickup',start[0]-6.4,start[1]+4,0);
  hearth=campfire(start[0]-3.4,start[1]+.5);
  fieldProp('crate',start[0]+4.6,start[1]-3);tent(start[0]-7,start[1]-2.4,1.1);
  stake(site(...one),'1');stake(site(...two),'2');socket(...three);
  footpath();
  prints([[34,40],[27,34],[20,30],[19.5,25]],.6,9);prints(trail,.95,7);prints([[-30,-16],[-14,-20],[2,-16],[20,-20],[30,-28],[20,-44],[4,-52]],.55,8);
  snapped(10.6,3.4,-2.2,1.75);snapped(omen[0]-1.2,omen[1]-1.6,2.5,1.75);snapped(-14,5,2.4,1.5);snapped(-42.4,-3,.6,1.6);snapped(-4,-30,1.9,1.8);snapped(27,-46,.4,1.7);snapped(48,-20,2.7,1.6);
  lattice(-9.6,-6.4,.4);lattice(-46,-25,1.2);lattice(12,-38,2);
  // The trapper's cabin. The windows are boarded over and the door is bolted until the men inside open it.
  const {H,L,skin}=openShell('Cabin',...lodge,7,5,{heights:[2.62],outer:0x5a4632,inner:0x8a7250,doors:[{c:0,w:1.2,top:2.1,kind:'room',color:0x6b4427}]});
  skin.window=(x,y,z,w,t,face)=>{
   const c=Math.cos(face),n=Math.sin(face),put=(u,v,o,a,b,d,col,roll=0)=>skin.box(x+u*c+o*n,y+v,z-u*n+o*c,Math.abs(n)>.5?d:a,b,Math.abs(n)>.5?a:d,col,roll*n,0,roll*c);
   put(0,0,.03,w+.16,t+.16,.07,0x4b3a28);put(0,0,.06,w,t,.05,0x0d0c0b);for(let i=0;i<3;i++)put(.05*(i-1),(i-1)*t*.36,.11,w+.42,.19,.05,[0x8b7350,0x7a6446,0x97805c][i],[.09,-.09,.06][i])
  };// Nobody has kept flowers here for years.
  const geo=skin.geo;skin.geo=(shape,...r)=>shape===leaf||shape===rock?skin:geo(shape,...r);buildingShell(skin,7,5,0x5a4632,0x3b3a34,'house',4);
  furnishCabin(H,L,'BUNKHOUSE',0x8a7250,'office');finishHouse(H);H.shy=true;H.leaving=new Set();cabin=H;H.doors.find(o=>o.side).locked=true;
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
  // The third marker, carried down here and rammed into the ground, with the cap hung on it.
  const post=site(clues[4].p[0]-.2,clues[4].p[1]-.6),hat=new T.Group();post.rotation.set(.1,.3,-.17,'YXZ');post.scale.setScalar(1.2);stake(post,'3',-.16);
  const k=sculpt(4),drab=0xb39c62,dim=0x8d7845;k.geo(sceneryRod,0,.035,0,.27,.07,.31,drab);k.geo(sceneryRod,0,.1,-.01,.285,.07,.32,drab,.06);k.geo(sceneryRod,0,.14,-.01,.25,.022,.29,dim,.06);k.geo(sceneryRod,0,.022,0,.278,.024,.318,dim);
  k.geo(sceneryRod,0,.018,.17,.24,.018,.2,dim,.22);for(let i=0;i<3;i++)for(const q of [-1,1])k.box(q*.036,.05+.034*i,.158,.086,.02,.014,0x3a2412,0,0,-q*.6);k.mesh(hat);
  // Made for a head. Pale cloth, dark stripes and a glint make up for the size.
  hat.position.set(.02,1.33,.01);hat.rotation.set(.12,.5,.2);hat.scale.setScalar(.6);post.add(hat);capGlint=glint(clues[4].p[0]-.1,heightAt(...clues[4].p)+1.75,clues[4].p[1]-.45,6);
  fire=campfire(...hill,true);fieldProp('drum',hill[0]+1.5,hill[1]+1.5);
  for(const [x,z,w,d,h] of [[lost[0]+2.4,lost[1]-1,3.2,6,2.8],[lost[0]-4.6,lost[1]-5,4,3.4,2.4],[lost[0]-5,lost[1]+5.4,5,3,3],[74,6,6,5,3],[52,-66,6,5,2.8],[-72,14,5,7,3],[20,72,6,5,2.6],[-62,-34,6,8,3],[58,36,6,7,3.2],[-58,30,5,6,2.6],[60,-40,5,4,2.2],[-44,-52,6,4,2.4],[34,56,7,5,3],[-36,80,6,5,2.6],[-60,-2,5,7,2.8]])outcrop(x,z,w,d,h,0x5d6067);
  for(const [x,z] of [[hill[0]-10,hill[1]+4.5],[hill[0]+10,hill[1]+1],[hill[0]+5.5,hill[1]+9.5],[-12,38],[8,33],[31,-5],[-46,-1],[20,-24],[-16,-31],[27,-36],[-22,61],[44,-33]])fieldProp('rock',x,z);
  stash=[medicalSupplies(-52,14),medicalSupplies(camp[0]-6.8,camp[1]+1),medicalSupplies(lodge[0]-3,lodge[1]+3.7)];
  pines();
  // Built now, because a coat takes a moment to grow.
  const far=6-fieldLimit;first=beastUnit(far,far);prowl=[beastUnit(far,far,{hp:2700}),beastUnit(far,far,{hp:2700})];pair=[beastUnit(far,far,{hp:2900}),beastUnit(far,far,{hp:2900})];stalker=beastUnit(far,far,{hp:3300});old=beastUnit(far,far,{silver:true,hp:6000,name:'old one'});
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
   const u=b.u;b.m.visible=alive(u)&&!u.beheld&&u.root.visible&&!u.aboard;if(!b.m.visible)continue;
   const want=u.root.rotation.y+(u.path?.length&&u.moving?0:.59);b.yaw+=wrap(want-b.yaw)*Math.min(1,dt*7);
   b.m.position.set(u.p.x,u.p.y+.075,u.p.z);b.m.rotation.y=b.yaw+.03*Math.sin(clock*1.3+u.p.x)
  }
  // These eyes have nothing behind them, so they keep farther off than anybody can see, whatever stands
  // in between. Come nearer and they close, to open again somewhere else out there.
  for(const w of watchers){
   if(w.on&&clock>w.on&&!w.shut&&team().some(u=>D(u.p,V(w.x,w.z))<13))w.shut=w.e.visible?clock:clock-1;
   if(w.shut&&clock>w.shut+.2){w.shut=0;const c=center(),[x,z]=edge(c,18+3*Math.random(),Math.atan2(w.x-c.x,w.z-c.z)+(Math.random()<.5?-1:1)*(.5+.8*Math.random()));w.x=x;w.z=z;w.on=clock+2+3*Math.random()}
   w.e.visible=!!w.on&&clock>w.on&&Math.sin(clock*.7+w.off*3)>-.93;w.e.scale.y=w.shut?Math.max(.05,1-(clock-w.shut)/.16):1;w.e.position.set(w.x+.1*Math.sin(clock*.4+w.off),1.95+w.off%.4,w.z)
  }
  glow.intensity=1.1*(.9+.1*Math.sin(clock*7.3));shiver(dt);fly(dt);burnStar();
  // In a scene nobody is steering them, so they turn here.
  if(insert&&fright)for(const u of fright.who.keys())if(u.turnTo!=null)face(u,u.turnTo,dt);
  for(const u of units)if(u.downed)knocked(u,dt);
  drape(dt);if(truck)drive(dt);
  for(const u of beasts)u.update(dt,seen);
 }
 // The first run-by, with the controls held so that nobody misses it. Nothing else is said until it is over.
 function runBy(){
  scene1=true;hush=true;calm();for(const u of team())u.line=null;running=[];
  const near=center(),others=team().filter(u=>u!==ridge.hero&&!u.actor),who=i=>others[i%Math.max(1,others.length)]||ridge.hero,cues=[];
  // It starts past the edge of the picture, however wide the screen is, and sets off sooner when it has farther to come.
  const wide=clamp(27*height/width,20,34),from=Math.min(near.x+9+wide*width/height/2,fieldLimit-6),off=Math.max(.9,1.5-(from-near.x-20)/8.6);
  let passed=0,gone=0;const cue=(at,fn)=>cues.push([at,fn]);
  cue(off,()=>{first.place(from,16.2);first.cross([[near.x+13,16.5],[near.x+4,16.1],[near.x-6,16.6],[near.x-16,16.2],[near.x-26,16.4],[near.x-38,15]],8.6,()=>first.withdraw());report('limb',first.p,'',1.6)});
  playScene({cast:[],hold:12.6,talk:true,view:t=>{
   for(let i=cues.length-1;i>=0;i--)if(t>=cues[i][0])cues.splice(i,1)[0][1]();
   const x=first.state==='cross'?first.p.x:t<off?from:near.x-26;
   // Nobody moves until it is level with them. Then every light in the squad goes after it.
   if(!passed&&x<near.x+7){
    passed=t;scare(first,14);for(const w of fright.who.values())w.chase=true;
    cue(t+.35,()=>speak(who(0),'What was that?',1.5));cue(t+1.4,()=>speak(who(3),'There! In the trees!',1.7))
   }
   if(passed&&!gone&&x<near.x-15){
    gone=t;for(const [i,w] of [...fright.who.values()].entries()){w.chase=false;w.next=clock+.5+.35*i}
    cue(t+.7,()=>speak(voice('medic'),'Where did it go? I lost it!',2.2));cue(t+2.2,()=>report('whoop',V(near.x-44,-2),'',1.3));cue(t+3.1,()=>speak(lead(),'Watch behind us. That was no deer.',3.2))
   }
   // One wide, steady shot: the squad, the timber and the place it comes out of. It leans after the runner
   // without ever letting go of the squad, and closes in on them once there is nothing left to see.
   const lag=clamp((near.x+5-x)/18,0,1),home=smooth((t-gone-.5)/1.6)*(gone?1:0);
   return {p:V(near.x+4.5-7.5*smooth(lag),(near.z+14)/2+.8).lerp(near,home*.85),size:wide-(wide-13)*home,yaw:0}
  },done(t){if(first.state==='cross')first.park();at+=t;for(const e of later)e.at+=t;calm();scare(first,3);hold=clock+3.4;hush=false}})
 }
 // They keep up with the squad wherever it goes, out of sight, and pick their moment. Anyone who catches
 // one at it sees it leave. Left alone it comes in fast, hits somebody and is gone again.
 function roam(t){
  if(clock<talking){prowlAt=Math.max(prowlAt,talking+5);if(prowler){prowler.withdraw();prowler=null}return}
  const wild=stage===2&&t>16||stage===5&&!met&&t>8||stage===6&&t>10&&(!bluffed||down(stalker)||stalker.parked)&&!signal;
  if(prowler&&(prowler.parked||down(prowler))){prowlAt=clock+(down(prowler)?30:prowler.bolted?4:14)+6*Math.random();prowler=null;if(stage<7)for(const w of watchers)w.on=0}
  if(!prowler){
   if(!wild||clock<prowlAt)return;
   prowler=prowl.filter(u=>!down(u)).sort((a,b)=>b.hp-a.hp)[0];if(!prowler)return;
   const c=center();prowler.place(...edge(c,17+5*Math.random(),6.283*Math.random()));prowler.watch();
   // Red eyes in the dark, on every side but the one that matters. There is nothing behind them to shoot.
   watchers.forEach((w,i)=>{w.on=0;if(i<3){const [x,z]=edge(c,18+3*Math.random(),i*2.1+Math.random());w.x=x;w.z=z;w.on=clock+4+3*i}});
   // On the trail it only follows them, to begin with. A squad that wanders is fair game.
   rushAt=Math.max(rushAt,clock+3.5+3*Math.random(),stage===2?at+58:0);return
  }
  if(prowler.bolted){const b=prowler.bolted;if(!prowler.told){prowler.told=b;const u=team().filter(u=>u!==ridge.hero&&!u.actor).sort((a,b)=>D(a.p,prowler.p)-D(b.p,prowler.p))[0];scare(prowler,3);if(u)speak(u,['There! It was right there!','It was watching us!','Behind the tree! It’s running!'][Math.floor(3*Math.random())],2.6)}return}
  if(prowler.state!=='watch')return;
  if(clock>rushAt-6)prowler.angry=true;
  if(!wild){prowler.withdraw();prowler=null;return}
  // They walked on. It has gone round through the trees and is ahead of them again.
  if(D(prowler.p,center())>25)prowler.place(...edge(center(),17+5*Math.random(),6.283*Math.random()));
  if(clock>rushAt){rushes++;rushAt=clock+34+22*Math.random();calm();prowler.raid();const u=voice(['gunner','scout','medic'][rushes%3]);after(.9,()=>speak(u,['Contact! It’s in with us!','It’s coming! It’s coming!','Close up! Close up!'][rushes%3],2.4))}
 }
 // A cut to black for a moment, so that nobody is seen changing places.
 function drapeOff(on){
  if(typeof Image==='undefined')return;
  if(!curtain){curtain=document.createElement('div');curtain.style.cssText='position:fixed;inset:0;z-index:5;background:#000;opacity:0;transition:opacity .45s;pointer-events:none';document.body.append(curtain);curtain.offsetWidth}
  curtain.style.opacity=on?1:0
 }
 // The way out. A troop truck comes in by the back road, swings round the pyre and takes on everybody who
 // is still alive, wherever they were: whoever was far off runs in out of the trees. Nobody can miss it.
 function extract(){
  const [x,z]=hill,road=new T.CatmullRomCurve3([[8,-118],[7,-86],[5.6,-70],[x+7.4,z-5],[x+7,z+2],[x+2.6,z+6.4],[x-3.4,z+5.8],[x-6.6,z+1],[x-6.4,z-5],[x-2,z-10.6],[4.4,-73],[7,-86],[8,-118],[8,-160]].map(p=>V(...p)),false,'centripetal'),long=road.getLength();
  let halt=0,best=9;for(let i=0;i<=400;i++){const p=road.getPointAt(i/400),d=Math.hypot(p.x-x+6.4,p.z-z+5);if(d<best){best=d;halt=i/400*long}}
  const g=new T.Group(),body=cargoTruck(true,true);scene.remove(body);body.position.z=3.4;g.add(body);scene.add(g);
  const m=new T.Mesh(new T.PlaneGeometry(9,15),new T.MeshBasicMaterial({map:light.beam,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.4}));m.geometry.rotateX(-Math.PI/2);m.geometry.translate(0,.1,-10.4);m.renderOrder=1;g.add(m);
  truck={g,road,long,halt,wheels:body.userData.wheels,s:14,v:15,t:0,riders:[],off:0,said:false,seats:0};
  operation.cinematic=operation.talk=true;document.body.classList.add('spoken');calm();hush=false;zone&&scene.remove(zone);
  const at=k=>road.getPointAt(k/long),clearOf=p=>{for(let k=14;k<halt+30;k+=.7)if(D(at(k),p)<2.7)return false;return true};
  // Bodies on the way are out of it before the picture comes back.
  for(const u of units)if(!alive(u)&&!clearOf(u.p)&&D(u.p,V(x,z))<18){const d=V(u.p.x-x,u.p.z-z).normalize();for(let r=1.8;r<14;r+=.4){const p=V(x+d.x*r,z+d.z*r);if(r>2&&clearOf(p)){u.root.position.x=p.x;u.root.position.z=p.z;break}}}
  let near=0,far=0;
  for(const u of team()){
   takeControl(u);u.path=[];u.focus=u.slot=u.aware=null;u.downed=null;u.actor=true;u.prone=u.watch=false;u.kneel=0;u.line=null;
   const away=D(u.p,V(x,z))>12;
   if(away||!clearOf(u.p)||D(u.p,V(x,z))<1.7){const a=away?0:near*.62+2.2,r=2.4+near%2*.7,p=away?V(x-13-far%2*1.1,z+4+far*1.25):V(x+Math.sin(a)*r,z+Math.cos(a)*r);away?far++:near++;u.p.set(p.x,heightAt(p.x,p.z),p.z)}
   u.root.rotation.set(0,Math.PI-.59,0);truck.riders.push({u,wait:0,on:0})
  }
  focus.set(x-1,0,z-1);zoom=27;angle=goalAngle=0;rangeView(V(x-3,z-2),21,0,46,5);report('bus',V(x+6,z-12),'',1);drapeOff(false)
 }
 function drive(dt){
  const r=truck,{g,road,halt}=r,[x,z]=hill;r.t+=dt;
  const left=halt-r.s;
  if(!r.off){r.v=left>0?Math.min(r.v,Math.sqrt(2*5.2*left)+.15):0;if(left<.05){r.v=0;r.here??=clock}}else r.v=Math.min(16,r.v+4.6*dt);
  r.s=Math.min(r.long-7,r.s+r.v*dt);
  // The front axle leads and the back follows it round, as it does on a real one.
  const p=road.getPointAt(clamp((r.s+2.4)/r.long,0,1)),q=road.getPointAt(clamp((r.s-2.4)/r.long,0,1)),mid=p.clone().add(q).multiplyScalar(.5),h=v=>horizon.outside(v.x,v.z)>0?horizon.surface(v.x,v.z)+.04:heightAt(v.x,v.z);
  g.position.set(mid.x,(h(p)+h(q))/2,mid.z);g.rotation.order='YXZ';g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);g.rotation.x=Math.atan2(h(p)-h(q),4.8)+.006*Math.sin(r.t*9)*Math.min(1,r.v);g.rotation.z=.012*Math.sin(r.t*6)*Math.min(1,r.v);
  for(const w of r.wheels)w.rotation.x=-r.s/.56;
  g.visible=r.s<r.long-8;g.updateMatrixWorld(true);
  if(r.v>4&&r.t%.12<dt)billow(g.localToWorld(new T.Vector3(0,.1,3.6)),V(0,0,.4),'dust',.6,1.2,.3);
  for(const b of barricades)if(!b.destroyed&&D(g.position,b)<5)setBroken(b,true);
  // They line up behind the tailgate, two abreast, nearest first.
  const place=i=>g.localToWorld(new T.Vector3(i%2?.45:-.45,0,4.7+Math.floor(i/2)*.75)),tail=place(0);
  if(r.here&&!r.said)r.riders.sort((a,b)=>D(a.u.p,tail)-D(b.u.p,tail));
  if(r.here&&!r.said){r.said=true;speak(lead(),'Let’s get out of here!',2.6)}
  let aboard=0,line=0;
  for(const [i,e] of r.riders.entries()){
   const u=e.u;if(!alive(u))continue;
   if(!u.aboard){
    // Up to the tailgate as the truck stops. After eight seconds nobody is left standing about.
    const spot=place(line++),first=line<3,late=r.here&&clock-r.here>8;
    if(!late&&(!r.here||!first||D(u.p,spot)>.4||clock<(r.gap||0))){
     const next=(r.here||left<9)&&D(u.p,spot)>.15?spot:null,to=next?Math.atan2(next.x-u.p.x,next.z-u.p.z)-.59:Math.atan2(g.position.x-u.p.x,g.position.z-u.p.z)-.59;
     if(next){const d=D(next,u.p),k=Math.min(d,dt*5.2);u.p.x+=(next.x-u.p.x)/(d||1)*k;u.p.z+=(next.z-u.p.z)/(d||1)*k;u.p.y=heightAt(u.p.x,u.p.z);u.step=(u.step+k/strideLength(u,k/dt))%1}
     face(u,to,dt);pose(u,null,!!next,dt);continue
    }
    // One at a time over the tailgate.
    r.gap=clock+.3;u.path=[];u.aboard=true;e.from=g.worldToLocal(u.p.clone());const n=r.seats++;e.side=n%2?1:-1;e.at=clock;e.seat=new T.Vector3(e.side*.62,1.14,.3+Math.floor(n/2)%6*.56)
   }
   const t=clock-e.at,up=smooth(t/.35),k=smooth((t-.25)/.5),sit=smooth((t-.6)/.35),v=e.from.clone().lerp(new T.Vector3(0,1.14,3.3),up).lerp(e.seat,k);
   u.p.copy(g.localToWorld(v));u.root.quaternion.copy(g.quaternion).multiply(new T.Quaternion().setFromAxisAngle(Y,Math.PI-.59*(1-sit)+wrap(-e.side*Math.PI/2-Math.PI)*sit));
   u.seat={gun:u.seat?.gun,k:sit,drop:.5,stoop:.7*up*(1-sit)};pose(u,null,t<.7,dt);if(t>1)aboard++
  }
  if(r.here&&!r.off&&aboard>=r.riders.filter(e=>alive(e.u)).length){r.off=clock;report('bus',g.position,'',1.1);rangeView(V(x+1,z-9),25,0,46,3.4)}
  if(r.off&&clock-r.off>3.2&&!ended)fieldWin(kids?'The big ones are asleep':'The woods let you go')
 }
 // Three blasts is the call for help. It carries a long way, and it leads to him.
 function whistle(){
  whistled=clock;for(let i=0;i<3;i++)anyway(i*.55,()=>{sound(2150,.03,.34);sound(2240,.018,.34)});
  const p=V(...lost);pings.push({x:p.x,z:p.z,label:'WHISTLE',until:clock+7});say('Three blasts on a whistle, to the '+compass(p)+'.')
 }
 const edge=(p,d,a)=>{for(let i=0;i<24;i++){const t=a+i*.26*(i%2?1:-1),x=inWoods(p.x+Math.sin(t)*d),z=inWoods(p.z+Math.cos(t)*d);if(!hit(x,z,.6)&&!seen({p:V(x,z)}))return [x,z]}return [inWoods(p.x+Math.sin(a)*d),inWoods(p.z+Math.cos(a)*d)]};
 function send(u,from,wait,d=23,bluff){const c=center();calm();u.place(...edge(c,d,from));u.hunt(wait,bluff)}
 const down=u=>u.hp<=0||u.gone,fighting=u=>!down(u)&&!u.parked&&!['watch','slip','leave','wait','cross'].includes(u.state);
 function tick(dt){
  life(dt);if(truck)return;
  for(let i=later.length-1;i>=0;i--)if(clock>=later[i].at){const [e]=later.splice(i,1);if(e.stage===undefined||e.stage===stage)e.fn()}
  for(let i=pings.length-1;i>=0;i--)if(clock>pings[i].until)pings.splice(i,1);
  for(const s of stash)s();
  const t=clock-at,friends=team();roam(t);
  if(!intro){intro=true;speak(lead(),'Night navigation. Three markers, then the instructors’ camp for coffee. Lights on, stay together.',6)}
  // Somebody was up on the rocks the whole time.
  if(!rescued&&(stage>2||found>4)&&stage!==4&&!(siege&&stage===5)&&stage<7&&clock-whistled>(whistled?38:9)&&!fright)whistle();
  if(!rescued&&reached(lost,4.6)){
   rescued=true;boone=fieldUnit('rifle',lost[0]+.6,lost[1]+2.6);boone.max=140;boone.hp=95;boone.path=route(boone.p,V(...lost));booneKit(boone);torch(boone);
   tale=kids?['Don’t squirt! Sergeant Boone. I run this course.','It came in behind the tents without a sound. It wanted to hug everybody.','Harris got the biggest hug of all. I ran for it, and left my cap on your marker so you’d know.','Stay close together. They’re shy of a crowd, and they can’t stand a big splash.']
    :['Don’t shoot! Sergeant Boone. I run this course.','It came in behind the tents. Not a sound. It had Harris over its head before anyone was on his feet.','It pulled him in half. I ran. I put my cap on your marker so somebody would know, and I blew that whistle all night.','Stay close together. They pick off whoever’s alone. And use your grenades. It’s the one thing they back away from.'];
   sound(680,.05,.3);refresh()
  }
  // He tells it once nothing has hold of them, and nothing else happens until he is done.
  if(tale&&!alive(boone))tale=null;
  if(tale&&!won&&!beasts.some(fighting)){
   const lines=tale,long=lines.length*5.4+3;tale=null;talking=clock+long;at+=long;if(siege)siege+=long;if(met)met+=long;for(const e of later)e.at+=long;
   lines.forEach((line,i)=>anyway(i*5.4+.1,()=>alive(boone)&&speak(boone,line,5.2)));anyway(lines.length*5.4,()=>speak(lead(),'You’re with us now, Sergeant.',3))
  }
  if(clock<talking)return;
  // Nothing has hold of them just now, so whatever is here can happen.
  const free=stage<3||stage===5&&(!met||!brewed&&!reached(porch,14))||stage===6&&!signal&&(down(stalker)||stalker.parked);
  if(!marks[0]&&free&&reached(one,3)){
   marks[0]=true;sound(620,.05,.25);speak(voice('scout'),'Marker one.',2.5);
   if(stage===0){next(1);nag=0;lull=clock+12;after(1.5,()=>knock(48,8,3));after(4.5,()=>speak(voice('gunner'),'Who chops wood at two in the morning?',3.4));after(8,()=>speak(lead(),'Nobody lives up here. Keep moving.',4))}
  }
  if(!marks[1]&&free&&reached(two,3)){marks[1]=true;hinted=clock;lull=clock+8;sound(620,.05,.25);speak(voice('scout'),'Marker two.',2.5);if(stage<2)after(3.6,()=>speak(voice('medic'),'What is that smell?',2.8))}
  // The long way in. Each sign gets its own stretch of trail and a silence after it: one knock, a broken pine,
  // three knocks, a whoop, the smell, the crickets stopping, then two small stones. The run-by waits for the stones.
  if(stage<2&&!scene1&&clock>lull){
   const far=p=>D(center(),V(...p));
   if(!told&&!marks[0]&&far(start)>20){told=1;lull=clock+7;knock(46,22,1)}
   else if(told<2&&marks[0]&&!marks[1]&&far(one)>26){told=2;lull=clock+8;whoop(-34,-12)}
   else if(told<3&&marks[1]&&far(two)>15){told=3;lull=clock+6;hush=true;say('The crickets stop.')}
  }
  if(!omened&&stage<2&&!scene1){const u=friends.find(f=>D(f.p,V(...omen))<4.6);if(u){omened=true;speak(u,'Something snapped this pine, it’s thicker than my leg...',4)}}
  if(!teased&&stage<2&&!scene1&&friends.some(u=>D(u.p,V(...three))<26)){
   teased=Math.max(clock+.5,lull);const wait=teased-clock;anyway(wait,tease);
   anyway(wait+1.7,()=>speak(voice('rifle'),kids?'Hey! Who threw that pine cone?':'Hey! Who threw that?',2.2));anyway(wait+4.1,()=>speak(voice('scout'),'That wasn’t one of us.',2.6));anyway(wait+6.4,()=>speak(lead(),'Keep moving.',1.8))
  }
  if(stage<2&&!scene1&&friends.some(u=>D(u.p,V(...three))<13)){if(clock>teased+7.6)runBy();return}
  if(!marks[2]&&free&&clock>hold&&reached(three,2.8)){
   marks[2]=true;sound(420,.05,.25);const lost=stage<2;speak(voice('scout'),'Marker three is gone. Pulled clean out of the ground.'+(lost?' There are tracks, going down into the trees.':''),lost?6.5:4);
   if(lost){next(2);nag=0;after(7,()=>speak(lead(),'The instructors aren’t answering. Follow the tracks. Stay close.',5))}
  }
  if(free)for(const [i,c] of clues.entries())if(!c.found){const u=friends.find(f=>D(f.p,V(...c.p))<4.2);if(u){
   if(stage<2){next(2);hush=false;after(5.4,()=>speak(lead(),'Forget the markers. The instructors need to hear about this. Follow the tracks.',4.5))}
   for(const o of clues.slice(0,i+1))o.found=true;found=Math.max(found,i+1);sound(520,.04,.2);nag=clock;
   if(c.text)speak(u,i<4?c.text:rescued?'That’s marker three. And there’s your cap, Sergeant.':marks[2]?c.text:'That’s marker three, a long way from home. And that’s Sergeant Boone’s cap on top of it.',5);
   if(i===4)capGlint.visible=false;
   // Later in the night they are only a story. On the way to the camp the woods answer.
   if(stage>2)break;
   if(i===1)after(4.5,()=>knock(-30,-22,2));
   if(i===3)after(5,()=>hear('howl',-52,-34,'HOWL'));break}}
  if(!campSeen&&free&&reached(camp,6)){
   campSeen=true;scene.remove(zone);next(3);calm();first.park();hush=true;
   speak(voice('medic'),kids?'What a mess. Did somebody have a pillow fight?':met?'So this was their camp. There’s blood everywhere.':'The camp’s torn to pieces. There’s blood. Where is everybody?',5);
   after(5.2,()=>speak(lead(),met?'We shouldn’t have come back here. Backs to each other.':'This is not the drill. Safeties off. Backs to each other.',4.5));
   after(9,()=>{report('howl',V(-54,-24),'',1.3);say('Something screams, close by.')});after(11.5,()=>{send(first,-2.4,2.4,21);next(4)});return
  }
  // The men in the cabin open to anybody, even with something on their heels.
  if(!met&&(free||stage===4)&&reached(porch,2.6)){
   met=clock;if(free){scene.remove(zone);next(5);hush=false}
   sound(300,.05,.2);speak(voice('medic'),'There’s a light on. Hey! Is anybody in there?',3.4);
   anyway(3.8,()=>{
    // Two of the instructors shut themselves in. They draw the bolt and come out armed, one behind the other.
    report('gate',V(...lodge),'',.8);const [x,z]=porch,[a,b]=lodge,p=fieldUnit('gunner',a,b+1.2),q=fieldUnit('rifle',a+.1,b+.2);cabin.doors.find(o=>o.side).locked=false;
    for(const [u,to] of [[p,[x-1.6,z+1.2]],[q,[x+1.8,z+1]]]){torch(u);cabin.leaving.add(u);u.path=route(u.p,V(...to))}refresh();
    speak(p,kids?'People! Real people! They’ve been knocking all night.':'You’re people. Thank God. They’ve been on the roof all night.',5);
    anyway(5.6,()=>speak(q,rescued?alive(boone)?'Sergeant! We thought it had you.':'It got Boone too. We’re all that’s left.':(campSeen?'':'The camp’s gone. ')+'Boone ran for the big rocks, a long way south-east. We never heard him again.',5))
   })
  }
  // Everybody knows where the pyre is. Nobody lights it while there are people out there to find.
  if(!pyreSeen&&free&&stage<6&&reached(hill,5)){pyreSeen=true;speak(lead(),'A signal pyre, stacked and dry. That and a flare will bring a truck. But first we find the others.',5)}
  // Slow going? Somebody checks the map.
  if(free&&stage!==2&&!bluffed&&clock-hinted>55){hinted=clock;speak(voice('scout'),(stage<2?'Marker '+['one','two','three'][due()]:stage===5?'That cabin':'The clearing')+' is to the '+compass(V(...stage<2?[one,two,three][due()]:stage===5?porch:hill))+' of us.',3.5)}
  if(stage===2){
   // It walks when they walk.
   if(found>1&&paced<1){paced=1;after(7,()=>{const c=center();pace(first,[c.x+12,c.z+17],[c.x-20,c.z+15],4.6,'Something’s keeping up with us.')})}
   if(found>3&&paced<2){paced=2;after(9,()=>{const c=center();pace(first,[c.x+16,c.z-15],[c.x-22,c.z-13],4.2,'There! It’s on the other side now!')})}
   // Lost the line? The knocking comes from where the tracks go.
   if(clock-Math.max(at,nag||0)>26){nag=clock;const c=clues.find(c=>!c.found),p=c?c.p:camp;knock(...p,2)}
  }else if(stage===4){
   if(!down(first))return;
   if(!ended0){
    ended0=clock;after(3,()=>speak(voice('scout'),cabinDone?'That’s another one down.':kids?'It’s asleep. It’s enormous.':'It’s dead. That is not a bear.',4));
    if(cabinDone){after(7,()=>speak(lead(),'Nobody left here to help. Get to the pyre.',4));after(8,()=>enter(6));return}
    after(7.5,()=>{knock(12,-48,3);after(3,()=>knock(-60,8,3))});
    after(13.5,()=>speak(lead(),met?'There are more of them. Back to the cabin. Go.':'There are more of them. There’s a trapper’s cabin to the east. Walls and a door. Go.',6));after(14,()=>enter(5))
   }
  }else if(stage===5){
   const c=center();
   if(!met&&paced<3&&c.x>-14){paced=3;whoop(-34,-34);after(2.2,()=>whoop(20,-42));after(4,()=>speak(voice('rifle'),'They’re talking to each other.',3.5))}
   if(!met&&paced<4&&c.x>5){paced=4;pace(pair[0],[c.x+20,c.z-14],[c.x-14,c.z-17],5,'Left side! It’s right there!')}
   if(met&&!brewed&&clock-met>14.8&&reached(porch,14)){
    brewed=clock;scene.remove(zone);hush=true;say('The woods go quiet.');
    after(2.5,()=>{siege=clock;knock(...lodge,3);speak(voice('gunner'),'Here it comes. Get away from the walls!',3.5)});
    after(9,()=>{send(pair[0],1.3,1.5,22);send(pair[1],-1.7,5,22)});after(10.5,()=>speak(voice('gunner'),'Both sides! They’re all around the cabin!',3))
   }
   if(siege&&clock-siege>12&&pair.every(down)&&!ended0){
    ended0=clock;cabinDone=true;after(3,()=>speak(lead(),pyreSeen?'We can’t stay here. Back to that pyre up north. We light it, send up a flare, and the truck will come up the back road.':'We can’t stay here. There’s a survey clearing up north, with a signal pyre. We light it, send up a flare, and the truck will come up the back road.',7));after(6,()=>enter(6))
   }
  }else if(stage===6){
   // One comes at them head on, stops, screams and is gone again.
   if(!bluffed&&friends.some(u=>u.p.z<-36&&u.p.x<36)){bluffed=true;hush=true;send(stalker,-1.6,1.2,21,true);after(2,()=>speak(voice('scout'),'Contact! It’s coming straight at us!',2.6));after(13,()=>knock(-30,-50,2))}
   if(bluffed&&(down(stalker)||stalker.parked)&&reached(hill,2.7)){
    signal+=dt;if(signal>=3){
     next(7);lit=1;scene.remove(zone);ended0=0;for(const [a,b,h] of [[0,0,1.2],[.4,.3,.7],[-.4,.2,.7]])burnOut(fire,V(hill[0]+a,hill[1]+b,h),600);lamp.position.set(hill[0],2.4,hill[1]);lamp.distance=22;
     signalFlare(friends.filter(u=>!u.actor).sort((a,b)=>D(a.p,V(...hill))-D(b.p,V(...hill)))[0]||lead());speak(lead(),'They’ll see that. Now we hold this light until the truck gets here.',5);report('blast',V(...hill),'',.25);
     watchers.forEach((w,i)=>{const [x,z]=edge(V(...hill),19+i%3*2,i*.9);w.x=x;w.z=z;w.on=clock+3+i*1.3});
     const [x,z]=hill;after(4,()=>knock(x+19,z-8,3));after(7,()=>knock(x-21,z-10,3));after(10,()=>knock(x+13,z+14,4));after(12.5,()=>speak(voice('medic'),'Eyes. In the trees. All around us.',4));
     after(19,()=>{if(!down(stalker))send(stalker,2.4,1.5,23)});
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
    if(!won){won=clock;for(const [i,w] of watchers.entries())after(1+i*.45,()=>{w.on=0});after(1.5,()=>speak(lead(),kids?'Everybody all right?':'Hold fire. They’re leaving.',2.6));after(3.4,()=>{report('bushorn',V(6,-90),'',1.4);pings.push({x:7,z:-72,label:'TRUCK',until:clock+3})})
     // Whatever is still out there goes, and lets go of anybody it has.
     for(const u of beasts)if(!down(u)&&!u.parked)u.leave()}
    if(clock-won>5.4)drapeOff(true);
    if(clock-won>6)extract()
   }
  }
 }
 function goal(){
  if(stage<2)return ['Lead the squad up the trail to marker one.','Follow the trail to marker two.','Follow the trail to marker three.'][due()];
  if(stage===2)return found||!marks[2]?'Follow the tracks. They run on '+compass(V(...(clues.find(c=>!c.found)?.p||camp)))+'.':'Marker three was torn out. Find the tracks beside it and follow them.';
  if(stage===3)return 'Search the instructors’ camp.';
  if(stage===4)return ended0?'Listen.':'Something is hunting the squad. Stay together and shoot for as long as you can see it.';
  if(stage===5)return !met?'Reach the trapper’s cabin to the '+compass(V(...porch))+'.':!brewed&&!reached(porch,14)?'Get back to the trapper’s cabin.':siege&&!pair.every(down)?'They are around the cabin. Watch both sides.':'Listen.';
  if(stage===6)return bluffed&&!down(stalker)&&!stalker.parked?'It is charging. Hold your ground.':signal?'Lighting the pyre and loading the flare. '+Math.ceil(3-signal)+'s.':'Reach the survey clearing to the '+compass(V(...hill))+', light the pyre and send up a flare.'+(rescued?'':' Sergeant Boone is still out there.');
  return down(old)?'The truck is coming.':'Hold the light. Do not let them pull anyone into the dark.'
 }
 function markers(){
  const list=[];
  if(stage<2)list.push([...[one,two,three][due()],'MARKER '+(due()+1)]);
  if(stage===2){const c=clues.find(c=>!c.found);list.push(c?[...c.p,'TRACKS']:[...camp,'CAMP'])}
  if(stage>4&&stage<7&&!campSeen)list.push([...camp,'CAMP','#d9c78e']);
  if(stage===3||stage===4&&!ended0)list.push([...camp,'CAMP']);
  if(stage===5&&!brewed)list.push([...porch,'CABIN']);if(stage===6)list.push([...hill,'SIGNAL PYRE']);
  if((siege||whistled)&&!rescued)list.push([...lost,siege?'BIG ROCKS':'WHISTLE','#d9c78e']);
  for(const p of pings)list.push([p.x,p.z,p.label,'#cdd9ee',true]);
  return list
 }
 const tasks=()=>stage===6&&bluffed?[{x:hill[0],z:hill[1],r:2.7,act:'light the pyre and send up a flare',who:()=>true,hold:true}]:[];
 function objectives(){
  const n=marks.filter(Boolean).length,off=stage>2&&n<3;
  return {main:[[off?'The drill is off':'Reach the three markers · '+n+'/3',off||n===3],
   (campSeen||stage===2)&&['Follow the tracks to the instructors’ camp',campSeen],
   campSeen&&stage!==3&&['Survive the attack on the camp',stage!==4||!!ended0],
   (stage===5||met||cabinDone)&&['Hold the trapper’s cabin',cabinDone],
   cabinDone&&['Light the pyre and send up a flare',stage>=7],
   stage>=7&&['Hold the light until they leave',!!won]],
   optional:[['Find the missing sergeant',rescued],stage>4&&!campSeen&&['Look over the instructors’ camp',false],['Bring everybody home, Sergeant Boone too',!!won&&rescued&&!units.some(u=>!u.enemy&&!alive(u)),!!won&&!rescued||units.some(u=>!u.enemy&&!alive(u))]]}
 }
 return {title:'Night Training',series:'BONUS CONTENT',brief:'A night navigation drill in the high timber, forty miles behind the line. Three markers and a hot drink at the instructors’ camp. The locals told us to camp somewhere else. We asked them why, and they changed the subject.',
  region:'mountains',ground:0x4d5240,stone:0x6b6d70,routes,sight:.62,build,deploy,tick,life,goal,markers,tasks,objectives,
  ambience:[{clip:'night',level:bedLevels.night,reach:9,near:()=>hush?60:0}],
  epilogue(){if(won&&!embers&&clock-won>9.5){embers=1;report('knock',V(hill[0],4-fieldLimit),'',1.4)}},
  // For the walkthrough check.
  probe:()=>({talking,cabin,riders:truck?.riders,roam:()=>({prowler,rushes,spare:()=>prowl.find(u=>!down(u))}),stage,marks,campSeen,met,cabinDone,pyreSeen,scene1,first,pair,stalker,old,rescued,clues,scared:()=>!!fright,spots:{one,two,three,camp,cabin:porch,hill,lost}})}
}
