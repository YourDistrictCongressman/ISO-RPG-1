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
const beasts=[];
function beastUnit(x,z,{silver=false,hp=2400,name='beast'}={}){
 if(kids)hp*=.6;
 const m=sasquatchModel(x,z,{silver}),eyes=eyeShine(),yaw0=Math.random()*6;
 m.root.traverse(o=>o.isMesh&&fogObject(o));m.root.visible=false;m.root.userData.floor=0;m.root.rotation.y=yaw0;
 const mark=ring(.8,0xff3b22);mark.visible=false;scene.add(mark);
 const model=new T.Object3D(),u={root:m.root,p:m.root.position,model,bones:{head:m.head},circle:mark,enemy:true,actor:true,beast:true,role:'beast',name,hp,max:hp,kneel:0,ammo:0,cd:0,seed:x+z,path:[],lastHit:-9,flinch:-9,silver};
 let state='wait',since=0,phase=0,speed=0,yaw=yaw0,target=null,path=[],plan=0,goal=null,done=null,hurtSum=0,breaks=0,roared=false,side=1,held=null,halves=null,grip=0,ripAfter=0,P=m.base(),from=P,blend=1,landed=false,shine=0,step=0,shotFrom=null;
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
   const a=a0+(i%2?1:-1)*(.5+.17*i),x=clamp(c.x+Math.sin(a)*range,-46,46),z=clamp(c.z+Math.cos(a)*range,-46,46);
   if(!hit(x,z,.6)&&!prey().some(v=>D(v.p,V(x,z))<range*.6)&&!inTeamSight(prey(),V(x,z)))return V(x,z)
  }
  return V(clamp(c.x+Math.sin(a0)*range,-46,46),clamp(c.z+Math.cos(a0)*range,-46,46))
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
  held=v;grip=0;v.actor=true;v.path=[];v.focus=v.slot=null;v.selected=false;v.circle.visible=false;v.beheld=u;ripAfter=clock+(u.silver?7:10);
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
   if(!roared&&d<10&&clear(u.p,target.p,.05)){roared=true;speed=0;set('roar');cry('beastroar');return P}
   if(d<1.5){
    speed=0;const frail=target.hp<.45*target.max;
    if(clock>ripAfter&&target!==ridge.hero&&prey().length>2&&(frail||Math.random()<.6))grab(target);
    else{side=wrap(toward(target.p)-yaw)>0?1:-1;set(Math.random()<.55?'smash':'swipe');cry('beastgrowl')}
    return P
   }
   go(target.p,u.silver?7.4:8.4,dt);return m.run(phase,speed)
  }
  if(state==='roar'){if(target)turn(toward(target.p),dt,4);if(since>1.05)set('charge');return m.roar(Math.min(1,since/1.05))}
  if(state==='smash'||state==='swipe'){
   const heavy=state==='smash',t=since/(heavy?1.05:.85),at=heavy?.48:.43;
   if(t<at&&target)turn(toward(target.p),dt,4);
   if(t>=at&&!landed){landed=true;const q=V(u.p.x+Math.sin(yaw)*1.1,u.p.z+Math.cos(yaw)*1.1);if(heavy){cry('smash',q);dust(q)}if(blow(heavy?84:52,heavy?2.05:2.2,heavy?3:6)&&!heavy)cry('punch',q)}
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
  if(state==='leave'){if(go(goal,8.5,dt)){remove();}return m.run(phase,speed)}
  return P
 }
 function dust(p){for(let i=0;i<7;i++){const a=i*.9;billow(p.clone().setY(p.y+.1),V(Math.sin(a)*1.6,Math.cos(a)*1.6,.5),'dust',.5,.8,.5)}}
 function remove(){u.gone=true;m.root.visible=eyes.visible=mark.visible=false;const i=units.indexOf(u);if(i>=0)units.splice(i,1)}
 u.hurt=(power,source)=>{
  if(u.hp<=0||state==='leave')return;
  power=godMode&&source?godDamage(u,power):power;u.hp-=power;hurtSum+=power;u.flinch=u.lastHit=clock;shotFrom=source;
  if(power>=15)spray(V(u.p.x,u.p.z,u.p.y+1.4),kids,.8,source);
  if(held){grip+=power;if(grip>=(u.silver?620:430)&&since<1.35){drop(20);cry('beastgrunt');set('charge')}}
  if(u.hp<=0){
   u.hp=0;drop(10);letGo();u.settled=true;mark.visible=false;u.selected=false;u.forward=speed>3;cry('beastroar',u.p,.8);set('dead');return
  }
  if(state==='lurk'&&since>.5){roared=true;set('charge')}
  if(breaks<(u.silver?2:1)&&hurtSum>.42*u.max&&['charge','roar','smash','swipe'].includes(state)){breaks++;goal=hideout(25);plan=0;cry('beastgrowl');set('flee')}
 };
 Object.assign(u,{
  // Walk somewhere unseen or seen, then stop. Harmless.
  cross(points,pace,then){const next=()=>{const p=points.shift();if(!p)return then?.();goal=V(...p);goal.pace=pace;done=next;plan=0;state==='cross'||set('cross')};next()},
  place(x,z){u.p.set(x,heightAt(x,z),z)},
  // From here on it hunts. It joins the unit list, so it can be seen and shot.
  hunt(wait=2.5){if(!units.includes(u))units.push(u);u.angry=true;goal=wait;set('lurk');cry('limb');if(!u.silver)cry('beastgrowl')},
  leave(){letGo();drop();goal=hideout(30);plan=0;set('leave')},
  vanish:remove,
  update(dt,seen){
   if(u.gone)return;
   if(state==='dead'){
    since+=dt;if(since<2.2)m.die(since,u.forward);m.ember(1-smooth(since/1.1));eyes.visible=false;return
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
   m.root.visible=clearFog||seen(u);
   eyes.visible=shine>.3&&!m.root.visible&&Math.sin(clock*.9+u.seed)>-.96;
   if(eyes.visible){m.root.updateMatrixWorld(true);m.head.localToWorld(eyes.position.set(0,.16,.2));eyes.rotation.y=yaw}
   mark.position.copy(u.p);mark.position.y+=.05
  }
 });
 Object.defineProperties(u,{state:{get:()=>state},held:{get:()=>held}});
 beasts.push(u);return u
}
function huntMission(){
 const start=[0,41],one=[-17,27],two=[13,10],camp=[-19,-15],hill=[9,-34],lost=[33,-13];
 // The way from the second marker to the camp, on foot and barefoot.
 const trail=[[14.5,8.4],[20,2],[18.4,-5.4],[9,-9],[-1,-6.6],[-10,-8.6],[-16,-12.6]];
 const clues=[
  {p:[20.4,.6],text:'Look at this. Barefoot, and longer than my forearm.'},
  {p:[14,-7.6],text:'That pine is as thick as my leg. Something snapped it at head height.'},
  {p:[.4,-7],text:'Somebody stacked these logs. You would need a crane.'},
  {p:[-9.6,-8.6],text:'That is Sergeant Boone’s cap. The marker is still tied to it.'}
 ];
 const opens=[[...start,8],[...one,4.4],[...two,4.6],[...camp,7.4],[...hill,9],[...lost,3.4],[-34,9,2.6]];
 const routes=[routeLine([[2,74],[1,58],[0,49],[...start],[-7,34],[...one],[-14,19],[-2,14],[...two]],2.6,'dirt'),
  routeLine([[...camp],[-13,-23],[-2,-29],[...hill],[15,-45],[18,-62],[14,-84]],2.8,'dirt')];
 const later=[],pings=[],watchers=[],beams=[];
 let stage=0,at=0,hearth,lamp,mist=[],fire,signal=0,lit=0,first,pair=[],old,extra=[],hush=false,sergeant,boone,stash=[],rescued=false,found=0,ended0=0,zone,nag=0,glimpse,talked=false,won=0,embers=0,intro=false;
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
  const roll=sceneryRandom(58),put=[];
  for(let i=0;i<2600&&put.length<215;i++){
   const x=(roll()-.5)*96,z=(roll()-.5)*96;
   if(opens.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||nearRoute(routes,x,z)<1.5||put.some(([a,b])=>Math.hypot(x-a,z-b)<4.1)||trail.some(([a,b])=>Math.hypot(x-a,z-b)<1.7)||clues.some(({p:[a,b]})=>Math.hypot(x-a,z-b)<3.2)||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<2.2))continue;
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
  for(let i=0;i<16;i++){
   const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.5}));m.rotation.x=-Math.PI/2;m.scale.set(17+i%5*3,11+i%4*2,1);
   m.position.set((i*37%97)-48,.5+i%3*.35,(i*61%95)-47);m.renderOrder=2;scene.add(m);mist.push(m)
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
  prints([[25,24],[18,17],[13,11.6],[14.5,8.4]],.6,9);prints(trail,.95,7);prints([[-22,-19],[-14,-26],[0,-33],[9,-38],[20,-47]],.55,8);
  snapped(15.6,-10.4,-2.2,1.75);snapped(-6.5,-3.4,2.4,1.5);snapped(-25.4,-9.6,.6,1.6);snapped(3,-24,1.9,1.8);
  lattice(.6,-10,.4);lattice(-27.5,-21,1.2);
  // The instructors' camp. It was tidy this afternoon.
  tent(camp[0]-4.4,camp[1]-2.4,.7,true);tent(camp[0]+1.4,camp[1]-4.6,-.5,true);tent(camp[0]-3.6,camp[1]+3.6,1.9);
  fieldProp('wreck',camp[0]+4.6,camp[1]+1.6,1);fieldProp('drum',camp[0]+1.8,camp[1]+4.4);fieldProp('crate',camp[0]-1.2,camp[1]-5.8);
  const mess=site(...camp),s=sculpt(33);
  for(let i=0;i<34;i++){const a=i*2.4,r=1+3.6*s.roll();s.box(r*Math.sin(a),.03+.03*s.roll(),r*Math.cos(a),.1+.3*s.roll(),.05,.08+.2*s.roll(),[0xe6dcb8,0x59613f,0x8a5a38,0xb9b2a0,0x2f3630][i%5],.3*s.roll(),a,.3*s.roll())}
  s.box(.8,.2,.4,.5,.34,.3,0x4a553a,.3,.6,.9);s.bar([.9,.3,.5],[2,.1,1.4],.03,0x20241d);s.mesh(mess);campfire(camp[0]+.2,camp[1]-.8);
  onGround(()=>{
   for(let i=0;i<5;i++){dc.strokeStyle='#2a1d1230';dc.lineWidth=.5-.06*i;dc.beginPath();dc.moveTo(camp[0]-1+i*.1,camp[1]-1);dc.quadraticCurveTo(camp[0]-4,camp[1]-6,camp[0]-9+i*.1,camp[1]-9);dc.stroke()}
   if(!kids)for(const [x,z,r] of [[camp[0]-.8,camp[1]-1.2,.8],[camp[0]-2.4,camp[1]-3.4,.6],[camp[0]-5.6,camp[1]-7,.45],[-9.6,-8.9,.3]])for(let i=0;i<9;i++){dc.fillStyle='#4a0d0d50';dc.beginPath();dc.ellipse(x+r*Math.sin(i*2.1)*.7,z+r*Math.cos(i*3.3)*.7,r*(.3+.05*i),r*(.2+.04*i),i,0,7);dc.fill()}
  });
  const cap=site(-9.6,-8.6),k=sculpt(4);k.rod(0,.07,0,.24,.12,0x5b6a3c);k.box(0,.03,.17,.2,.02,.14,0x4d5a33);k.box(.3,.03,0,.5,.05,.07,0xb98a55,0,.5);k.mesh(cap);
  fire=campfire(...hill,true);fieldProp('drum',hill[0]+2.8,hill[1]+1.4);
  for(const [x,z,w,d,h] of [[lost[0]+2.4,lost[1]-1,3.2,6,2.8],[-41,-30,6,8,3],[40,27,6,7,3.2],[-40,18,5,6,2.6],[27,-30,5,4,2.2],[-30,-37,6,4,2.4]])outcrop(x,z,w,d,h,0x5d6067);
  for(const [x,z] of [[hill[0]-5.6,hill[1]+2],[hill[0]+5.4,hill[1]-2.4],[hill[0]+1,hill[1]+6],[-8,22],[6,17],[24,-3],[-30,-3]])fieldProp('rock',x,z);
  stash=[medicalSupplies(-34,9),medicalSupplies(camp[0]-6.8,camp[1]+1)];
  pines();
  // Built now, because a coat takes a moment to grow.
  first=beastUnit(-40,-40);pair=[beastUnit(-42,-40),beastUnit(42,-42)];old=beastUnit(0,-49,{silver:true,hp:4000,name:'old one'});
  if(onHard())extra=[beastUnit(44,-20)];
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
 const seen=u=>team().some(f=>canSee(f,u.p,null));
 // Lights, mist and anything on legs. It goes on through the report, so nothing freezes in mid stride.
 function life(dt){
  for(const m of mist){m.position.x+=dt*.35;if(m.position.x>54)m.position.x=-54}
  lamp.intensity=(lit?2.6:1.5)*(.86+.1*Math.sin(clock*9)+.08*Math.sin(clock*23.7));
  for(const b of beams){
   const u=b.u;b.m.visible=alive(u)&&!u.beheld&&u.root.visible;if(!b.m.visible)continue;
   const want=u.root.rotation.y+(u.path?.length&&u.moving?0:.59);b.yaw+=wrap(want-b.yaw)*Math.min(1,dt*7);
   b.m.position.set(u.p.x,u.p.y+.075,u.p.z);b.m.rotation.y=b.yaw+.03*Math.sin(clock*1.3+u.p.x)
  }
  for(const w of watchers){w.e.visible=!!w.on&&clock>w.on&&Math.sin(clock*.7+w.off*3)>-.93&&!team().some(u=>D(u.p,w.e.position)<9);w.e.position.set(w.x+.1*Math.sin(clock*.4+w.off),1.95+w.off%.4,w.z)}
  for(const u of beasts)u.update(dt,seen);
  for(let i=units.length-1;i>=0;i--){const v=units[i],s=v.shove;if(!s)continue;if(clock>s.until||!alive(v)){v.shove=null;continue}
   const k=dt/.38,x=v.p.x+s.x*k*.6,z=v.p.z+s.z*k*.6;if(!hit(x,z,.28))v.p.set(x,heightAt(x,z),z)}
 }
 const edge=(p,d,a)=>{for(let i=0;i<24;i++){const t=a+i*.26*(i%2?1:-1),x=clamp(p.x+Math.sin(t)*d,-46,46),z=clamp(p.z+Math.cos(t)*d,-46,46);if(!hit(x,z,.6)&&!seen({p:V(x,z)}))return [x,z]}return [clamp(p.x+Math.sin(a)*d,-46,46),clamp(p.z+Math.cos(a)*d,-46,46)]};
 function send(u,from,wait,d=23){const c=center();u.place(...edge(c,d,from));u.hunt(wait)}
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
   if(t>9&&!nag){nag=1;knock(34,8,1)}
   if(reached(one,3)){next(1);sound(620,.05,.25);speak(voice('scout'),'Marker one.',2.5);nag=0;after(3,()=>knock(36,-4,3));after(7.5,()=>speak(voice('gunner'),'Who chops wood at two in the morning?',4));after(12.5,()=>speak(lead(),'Nobody lives up here. Keep moving.',4))}
  }else if(stage===1){
   if(!talked&&friends.some(u=>D(u.p,V(...two))<13)){
    talked=true;hush=true;
    // It crosses the light once, not looking at anybody.
    first.place(27,3);first.cross([[21,2.4],[11,1],[0,-2],[-14,3],[-30,-4]],5.2,()=>first.place(-44,-44));
    after(1.7,()=>{const u=friends.find(f=>D(f.p,first.p)<24)||voice('scout');speak(u,'Movement! Did you see that? That was no deer.',4)});after(5.2,()=>whoop(-32,-6))
   }
   if(reached(two,2.8)){next(2);nag=0;sound(420,.05,.25);speak(voice('scout'),'Marker two is gone. Pulled clean out of the ground. There are tracks, going down into the trees.',6.5);after(7,()=>speak(lead(),'The instructors aren’t answering. Follow the tracks. Stay close.',5))}
  }else if(stage===2){
   if(t>14)hush=false;
   for(const [i,c] of clues.entries())if(!c.found){const u=friends.find(f=>D(f.p,V(...c.p))<4.2);if(u){for(const o of clues.slice(0,i+1))o.found=true;found=i+1;speak(u,c.text,5);sound(520,.04,.2);nag=clock;if(i===1)after(4.5,()=>knock(-24,-12,2));if(i===2)after(5,()=>hear('howl',-34,-30,'HOWL'))}break}
   // Lost the line? The knocking comes from where the tracks go.
   if(clock-Math.max(at,nag||0)>26){nag=clock;const c=clues.find(c=>!c.found),p=c?c.p:camp;knock(...p,2)}
   if(reached(camp,6)){next(3);hush=true;speak(voice('medic'),kids?'What a mess. Did somebody have a pillow fight?':'The camp’s torn to pieces. There’s blood. Where is everybody?',5);after(5.2,()=>speak(lead(),'This is not the drill. Safeties off. Backs to each other.',4.5));after(9,()=>{report('howl',V(-34,-26),'',1.3);say('Something screams, close by.')});after(11.5,()=>{send(first,-2.4,2.4,21);next(4)})}
  }else if(stage===4){
   if(!down(first))return;
   if(!ended0){ended0=clock;after(3,()=>speak(voice('scout'),kids?'It’s asleep. It’s enormous.':'It’s dead. That is not a bear.',4));after(7.5,()=>{knock(30,-40,3);after(3,()=>knock(-40,2,3))});after(13.5,()=>speak(lead(),'There are more of them. The survey clearing is north, with a signal pyre. Light it and the truck will come up the back road.',7));after(14,()=>{next(5);ended0=0;hush=false;zone=fieldZone(...hill,2.7)})}
  }else if(stage===5){
   if(!ended0&&friends.some(u=>u.p.z<-23&&u.p.x>-15)){ended0=clock;hush=true;whoop(20,-20);after(1.6,()=>whoop(-24,-36));after(3,()=>{send(pair[0],1.3,1.5,22);send(pair[1],-1.7,4.5,22)});after(3.4,()=>speak(voice('gunner'),'Both sides! They’re herding us!',3))}
   if(ended0&&pair.every(down)&&clock-ended0>5&&reached(hill,2.7)){
    signal+=dt;if(signal>=3){
     next(6);lit=1;scene.remove(zone);ended0=0;for(const [a,b,h] of [[0,0,1.2],[.4,.3,.7],[-.4,.2,.7]])burnOut(fire,V(hill[0]+a,hill[1]+b,h),600);lamp.position.set(hill[0],2.4,hill[1]);lamp.distance=22;
     speak(lead(),'Pyre’s lit. Now we hold this light until the truck gets here.',5);report('blast',V(...hill),'',.25);
     watchers.forEach((w,i)=>{const [x,z]=edge(V(...hill),19+i%3*2,i*.9);w.x=x;w.z=z;w.on=clock+3+i*1.3});
     after(4,()=>knock(28,-42,3));after(7,()=>knock(-12,-46,3));after(10,()=>knock(22,-20,4));after(12.5,()=>speak(voice('medic'),'Eyes. In the trees. All around us.',4));
     after(15,()=>{for(const u of extra)send(u,1.6,2)});
     after(22,()=>{hush=true;say('The knocking stops. So do the crickets.')});
     after(27,()=>{hear('howl',2,-47,'HOWL');after(2.4,()=>{old.place(...edge(V(...hill),24,Math.PI));old.hunt(3);speak(voice('gunner'),'Oh, that one’s big.',3)})})
    }
   }else if(!reached(hill,2.7))signal=Math.max(0,signal-dt)
  }else if(stage===6){
   if(down(old)&&extra.every(down)){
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
  if(stage===5)return ended0&&!pair.every(down)?'Two of them. Watch both sides.':signal?'Lighting the pyre. '+Math.ceil(3-signal)+'s.':'Reach the survey clearing in the north and light the signal pyre.';
  return down(old)?'They are leaving.':'Hold the light. Do not let them pull anyone into the dark.'
 }
 function markers(){
  const list=[];
  if(stage===0)list.push([...one,'MARKER 1']);if(stage===1)list.push([...two,'MARKER 2']);
  if(stage===2)for(const c of clues)if(c.found&&c===clues.filter(c=>c.found).at(-1))list.push([...c.p,'TRACKS','#d9c78e']);
  if(stage===3||stage===4&&!ended0)list.push([...camp,'CAMP']);
  if(stage===5)list.push([...hill,'SIGNAL PYRE']);
  for(const p of pings)list.push([p.x,p.z,p.label,'#cdd9ee',true]);
  return list
 }
 const tasks=()=>stage===5&&pair.every(down)?[{x:hill[0],z:hill[1],r:2.7,act:'light the pyre',who:()=>true,hold:true}]:[];
 function objectives(){
  return {main:[['Reach the two markers · '+Math.min(2,stage)+'/2',stage>=2],
   stage>=2&&['Follow the tracks to the instructors’ camp',stage>=3],
   stage>=4&&['Survive the attack on the camp',stage>=5||ended0>0&&stage===4],
   stage>=5&&['Light the signal pyre in the clearing',stage>=6],
   stage>=6&&['Hold the light until they leave',!!won]],
   optional:[['Find the missing sergeant',rescued],['Bring everybody home',won?!units.some(u=>!u.enemy&&!alive(u)):false,units.some(u=>!u.enemy&&!alive(u))]]}
 }
 return {title:'Bigfoot Hunt',series:'BONUS CONTENT',brief:'A night navigation drill in the high timber, forty miles behind the line. Two markers and a hot drink at the instructors’ camp. The locals told us to camp somewhere else. We asked them why, and they changed the subject.',
  region:'mountains',ground:0x4d5240,stone:0x6b6d70,routes,sight:.62,build,deploy,tick,life,goal,markers,tasks,objectives,
  ambience:[{clip:'night',level:bedLevels.night,reach:9,near:()=>hush?60:0}],
  epilogue(){if(won&&!embers&&clock-won>9.5){embers=1;report('knock',V(0,-46),'',1.4)}},
  // For the walkthrough check.
  probe:()=>({stage,first,pair,old,rescued,clues,spots:{one,two,camp,hill,lost}})}
}
