'use strict';
// Mech Battle (Test/Debug). No base and no infantry: the player drives one machine and leads five more against the same number.
//  ?view=shoulder  From the seat or over the shoulder, under an open sky.   ?view=twin  From above, as a twin-stick shooter.
// Both are the same battle. The view is fixed for the whole match. Driving itself is in tanktest.js (hold).
function mechBattle(){
const seated=options.get('view')!=='twin',shop=conceptTanks=makeConceptTanks(),EDGE=116,PI=Math.PI,Y=new T.Vector3(0,1,0);
const homes=[V(-84,84),V(84,-84)],homeOf=enemy=>homes[+!!enemy];
// ---- What can be driven. Guns reach farther here than in the other missions, and hurt armor more.
const of=(mech,extra)=>{const k=shop.mechs.filter(k=>k.mech===mech),base=k.find(k=>!k.enter)||k[0];return {...base,tag:'MECH',...extra}};
const RIDES={
 norther:of('norther',{id:'Norther Mk II',hp:900,speed:6.6,turn:3.2,range:25,ap:2.2,rack:8,note:'Two rotary cannon and sixteen tubes of homing missiles. Fast, and built to kill armor.',special:'Missiles'}),
 maverick:of('maverick',{id:'Maverick',hp:1050,speed:4.6,turn:2.6,range:22,hit:1,note:'The bull. Howitzers, and a charge that guts whatever it hits.',special:'Charge'}),
 gunslinger:of('gunslinger',{id:'Gunslinger II',hp:620,speed:6,turn:3.2,range:26,hit:.42,rack:4,note:'A revolver cannon that hardly ever stops. Light armor.',special:'Missiles'}),
 roughneck:of('roughneck',{id:'Roughneck II',hp:900,speed:4,turn:2.2,range:29,hit:1.15,rack:4,note:'Long-recoil siege cannon. Slow, and hits from far away.',special:'Missiles'}),
 ranger:of('ranger',{id:'Ranger',hp:720,speed:6.4,turn:3.2,range:22,ap:2,rack:4,note:'Two rotary cannon on a light frame.',special:'Missiles'}),
 tinstar:of('tinstar',{id:'Tin Star',hp:850,speed:5,turn:2.6,range:22,ap:2,note:'A 1953 parade robot with one very big homing rocket.',special:'Rocket'}),
 tank:{id:'Behemoth',hp:620,speed:5,range:25,wait:3.4,tag:'B'}
};
RIDES.armor={...RIDES.tank,rack:4,note:'The main battle tank, with a rocket box bolted to its turret. Twin guns and thick armor.',special:'Missiles'};
// More than they stand in the other missions, or a fight would be over before anybody can maneuver.
for(const k of Object.values(RIDES)){k.hp=Math.round(k.hp*1.6);const ap=k.ap;k.shoot=(u,t)=>{const n=shots.length,own=shop.shoot(u,t);if(ap)for(const s of shots.slice(n))if(s.power)s.power=[10,ap];return own}}
// A machine the player drives takes more, because everybody shoots at it.
const SQUAD=['norther','maverick','tank','tank','gunslinger','ranger'],picks=['norther','maverick','gunslinger','roughneck','ranger','tinstar','armor'],handicap=1.3;
const reloads={Missiles:8,Charge:7,Rocket:20};

// ---- The ground. Hills are broad enough to walk over and high enough to hide behind. Anything built stands on the flat.
const ZONES=[{name:'A',x:-54,z:-50},{name:'B',x:0,z:0},{name:'C',x:54,z:50}].map(z=>({...z,r:11,owner:0,t:0}));
const both=list=>list.flatMap(([x,z,...o])=>[[x,z,...o],[-x,-z,...o]]);
const HILLS=both([[-43,45,14,6.3],[-8,68,12,5],[-76,14,12,5.6],[-27,-27,10,4.6],[-88,-70,11,6],[-22,34,8,3.2],[-34,88,11,5],[-86,-22,10,4.4],[-16,-62,11,5.4]]);
const FLATS=[...ZONES.map(z=>[z.x,z.z,15,8]),...homes.map(p=>[p.x,p.z,17,10]),[0,0,25,8]];
const N=EDGE*2+1,grid=new Float32Array(N*N);
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
 const x=i-EDGE,z=j-EDGE;let y=0;for(const [a,b,r,h] of HILLS)y=Math.max(y,h*Math.exp(-((((x-a)**2+(z-b)**2)/(r*r))**1.35)));
 y+=.22*Math.sin(x*.19+1)*Math.sin(z*.23)+.1*Math.sin(x*.5)*Math.cos(z*.41);
 for(const [a,b,r,soft] of FLATS)y*=smooth((Math.hypot(x-a,z-b)-r)/soft);
 grid[i*N+j]=Math.max(0,y)*smooth((fieldLimit-Math.max(Math.abs(x),Math.abs(z)))/12)
}
function groundAt(x,z){
 x+=EDGE;z+=EDGE;if(!(x>=0&&z>=0&&x<N-1&&z<N-1))return 0;
 const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,k=i*N+j;
 return (grid[k]*(1-b)+grid[k+1]*b)*(1-a)+(grid[k+N]*(1-b)+grid[k+N+1]*b)*a
}
const BUILDINGS=[['barracks',-19,-12,1],['depot',-18,11,0],['factory',-2,-24,0]],SIZES={barracks:[12,9],depot:[12,9],factory:[15,12],core:[12,12],yard:[15,12],radar:[12,9]};
function build(){
 const g=new T.PlaneGeometry(EDGE*2,EDGE*2,N-1,N-1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,groundAt(p.getX(i),-p.getY(i)));
 g.computeVertexNormals();ground.geometry.dispose();ground.geometry=g;
 const put=(type,x,z,turn,enemy)=>{const m=baseModel(type,enemy),[w,d]=SIZES[type];m.show?.(1);m.g.position.set(x,0,z);m.g.rotation.y=turn*PI/2;scene.add(m.g);blocks.push({x,z,w:(turn%2?d:w)-.6,d:(turn%2?w:d)-.6,h:m.h})};
 for(const [type,x,z,turn] of BUILDINGS){put(type,x,z,turn);put(type,-x,-z,(turn+2)%4)}
 put('radar',-72,-52,1);put('radar',72,52,3);put('depot',-52,-68,0);put('depot',52,68,2);
 put('core',-98,88,1);put('factory',-90,99,2);put('core',98,-88,3,true);put('factory',90,-99,0,true);
 const props={stack:[[-44,-40,1],[-64,-36,0],[-34,10,1],[10,42,0],[-60,62,1]],container:[[-41,-58,0],[9,-11,1],[-30,-2,0],[-66,-62,1],[24,-40,1],[-62,34,0]],wall:[[-46,-36,0],[-50,-36,0],[-9,10,0],[-5,10,0],[-70,-38,1],[30,-16,1],[-72,68,0],[-76,68,0],[-40,20,1]],truck:[[-28,20,1],[-78,-58,0]],wreck:[[12,-44,0],[-60,-20,1],[-14,48,1]]};
 for(const [type,list] of Object.entries(props))for(const [x,z,turn] of both(list))fieldProp(type,x,z,turn);
 for(const [x,z,w,d,h] of both([[-58,8,9,6,4.6],[-24,58,7,9,5],[-98,40,8,12,6],[-40,-84,12,7,5.4],[-6,-88,8,6,4.4],[36,-64,6,9,4.8]]))outcrop(x,z,w,d,h+groundAt(x,z),0xa9693f);
 for(const [x,z] of both([[-70,44],[-52,70],[-30,66],[-100,10],[-34,-10],[-20,-44],[-70,-84],[-100,-46],[14,-58],[40,-34],[-4,90],[-62,92]]))fieldProp('tree',x,z,0);
 for(const z of ZONES){
  z.ring=fieldZone(z.x,z.z,z.r,0xffe2a0);z.ring.position.y=.07;
  z.beam=new T.Mesh(new T.CylinderGeometry(.35,.35,60,8,1,true),new T.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:.3,depthWrite:false,fog:false,side:T.DoubleSide}));z.beam.position.set(z.x,30,z.z);scene.add(z.beam)
 }

}
// The sky goes along with the camera, and haze hides where the ground ends. Neither shows from above.
let sky=null;
function openSky(){
 const g=new T.SphereGeometry(390,24,16),c=[],low=new T.Color(0xf3cf9c).convertSRGBToLinear(),mid=new T.Color(0x9fb9c4).convertSRGBToLinear(),top=new T.Color(0x3f6f9e).convertSRGBToLinear(),p=g.attributes.position,k=new T.Color();
 for(let i=0;i<p.count;i++){const h=p.getY(i)/390;k.copy(low).lerp(mid,smooth(h/.28)).lerp(top,smooth((h-.2)/.7));c.push(k.r,k.g,k.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const dome=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-10;dome.frustumCulled=false;
 const sunny=new T.Mesh(new T.CircleGeometry(13,24),new T.MeshBasicMaterial({color:0xfff3d0,fog:false,depthWrite:false}));sunny.position.copy(sunward).setLength(370);sunny.lookAt(0,0,0);sunny.renderOrder=-9;
 const plain=new T.Mesh(new T.CircleGeometry(420,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xc08d58}));plain.position.y=-.6;
 sky=new T.Group();sky.add(dome,sunny,plain);sky.visible=false;scene.add(sky);scene.fog=new T.Fog(0xf3cf9c,1e5,2e5)
}
function lookUp(){
 if(!sky)return;const on=!!cam.isPerspectiveCamera;sky.visible=on;sky.position.set(cam.position.x,0,cam.position.z);scene.fog.near=on?70:1e5;scene.fog.far=on?330:2e5
 // Smoke right in front of the eye would blot out the whole screen.
 if(on)for(const e of effects)if(e.m?.isSprite)e.m.visible=e.m.position.distanceTo(cam.position)>5.5
}

// ---- Machines. SSF mechs are the same castings with red and blue changed over, so tan turns to steel and red trim to blue.
let steel=null;
function repaint(u){
 const own=shop.paint;steel??=Object.assign(own.clone(),{onBeforeCompile:s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.bgr,vec3(dot(diffuseColor.rgb,vec3(.33))),.3);')},customProgramCacheKey:()=>'ssf-steel'});
 u.root.traverse(m=>{if(m.isMesh&&m.material?.vertexColors&&!m.material.transparent)m.material=steel})
}
let boxShape=null;
function podOn(part,size,x,y,z){const m=new T.Mesh(boxShape??=shop.rocketBox(),shop.paint);m.scale.setScalar(size);m.position.set(x,y,z);m.castShadow=true;part.add(m);return m}
function make(key,x,z,enemy){
 const k=RIDES[key];let u;
 if(key==='tank'||key==='armor'){u=behemoth(x,z,enemy);u.hp=u.max=k.hp;u.kind=k;if(k.rack)u.pods=[podOn(u.turret,.8,0,1.5,-1)]}
 else{
  u=shop.buildMech(k,x,z);u.enemy=enemy;
  if(k.rack){
const big=key==='norther';u.pods=(big?[-1,1]:[1]).map(q=>podOn(u.mech.torso,big?.62:.46,q*(big?.66:.5),big?1.72:1.66,-.42))
  }
  if(enemy)repaint(u);if(k.enter){const e=fieldUnit('pilot',x,z,enemy,0);shop.seatPilot(e,u)}
 }
 Object.assign(u,{key,post:true,order:{type:'free'},loaded:clock+4});u.p.copy(groundV(x,z));
 const yaw=enemy?-PI/4:PI*.75;u.root.rotation.y=u.lastYaw=yaw;if(u.was)u.was.yaw=yaw;return u
}

// ---- Orbital drop. Everything arrives in a pod, and stays out of the fight until it is down.
const DROP=2.7,HIGH=96,drops=[];
let podShape=null;
function podded(){
 podShape??=(()=>{const s=sculpt(5);s.rod(0,.25,0,2.4,.5,0x2b2b2e);s.rod(0,.7,0,3.7,.5,0x3a3a3e);for(let i=0;i<4;i++){const a=i*PI/2+PI/4,x=Math.sin(a),z=Math.cos(a);s.box(x*1.75,2.4,z*1.75,1.9,3.4,.14,0x8b8f86,-.1,a);s.box(x*1.85,1.2,z*1.85,1.2,.3,.16,0xff7a2f,-.1,a);s.bar([x*1.5,4,z*1.5],[x*.9,5.1,z*.9],.07,0x55585a)}return s.build()})();
 const m=new T.Mesh(podShape,shop.paint);m.castShadow=true;scene.add(m);return m
}
// The nearest open ground to a wish, away from everybody else.
function open(p,r=2.2,but=null){
 for(let i=0;i<500;i++){const d=.8*Math.sqrt(i),q=groundV(p.x+d*Math.sin(i*2.4),p.z+d*Math.cos(i*2.4));if(!hit(q.x,q.z,r)&&outOfPlay(q)<-4&&!units.some(v=>v!==but&&v.tank&&alive(v)&&D(v.p,q)<4))return q}return groundV(p.x,p.z)
}
function drop(key,enemy,at){
 const p=open(at),u=make(key,p.x,p.z,enemy);u.dummy=true;u.lift0=u.model.position.y;u.drop={t:0,pod:podded()};lower(u,0);drops.push(u);return u
}
function lower(u,dt){
 const d=u.drop;d.t=Math.min(1,d.t+dt/DROP);u.altitude=HIGH*(1-d.t)**1.15;u.model.position.y=u.lift0+u.altitude;const q=u.p.clone().setY(u.p.y+u.altitude);d.pod.position.copy(q);d.pod.rotation.y=u.root.rotation.y;
 if(u.driver)u.driver.root.visible=false;
 if(dt){if(u===me&&seated&&cockpit){const a=Math.random()*6.28;billow(q.clone().add(V(3*Math.sin(a),3*Math.cos(a),-1)),V(3*Math.sin(a),3*Math.cos(a),12),'flame',1.1,.3,.7)}else for(let i=0;i<2;i++)billow(q.clone().add(V(Math.random()-.5,Math.random()-.5,-.3)),V((Math.random()-.5)*2,(Math.random()-.5)*2,9),'flame',1.7,.35,.9);if(Math.random()<.4&&!(u===me&&seated))billow(q,V(0,0,5),'soot',2.2,1.1,.4)}
 if(d.t<1)return;
 scene.remove(d.pod);u.drop=null;u.altitude=0;u.model.position.y=u.lift0;u.dummy=false;u.cd=.8;u.safe=clock+3;
 for(let i=0;i<16;i++){const a=i*PI/8;billow(u.p.clone().setY(u.p.y+.3),V(9*Math.sin(a),9*Math.cos(a),1),'dust',3,1.2,.8)}
 illuminate(u.p.clone().setY(u.p.y+1),0xffb239,10,8,.2);report('blast',u.p);report('smash',u.p,'',1.2);
 for(const v of units)if(v!==u&&alive(v)&&v.tank&&!v.dummy&&v.enemy!==u.enemy&&D(v.p,u.p)<6)damage(v,220,u.p.clone(),true);
 if(u.mech)u.jolt={at:clock,quiet:true,d:V(0,1),size:1,from:u.p.clone().add(V(0,2)),push:0,spot:new T.Vector3(),smoke:9,x:0,z:0};
 if(u===me&&shop.grip){if(seated)shop.grip.pitch=-.03;say(seated?'Down. Follow the compass to the nearest point.':'Down. Take the points.')}
}

// ---- Missiles. They leave the tubes one after another, fan out and close on the target. Hills and walls stop them.
const later=[];
function volley(u,foe,spot){
 const n=u.kind.rack,power=1;u.loaded=clock+reloads.Missiles*(u===me?1:1.6);
 for(let i=0;i<n;i++)later.push({at:clock+i*.1,fn(){
  if(!alive(u)||u.dummy)return;const pod=u.pods[i%u.pods.length],start=pod.localToWorld(new T.Vector3(((i>>1)%4-1.5)*.21,0,.7)),end=foe?foe.p.clone():spot.clone(),yaw=u.root.rotation.y+u.turret.rotation.y+((i%4)-1.5)*.3,far=D(start,end);
  const bend=start.clone().add(V(Math.sin(yaw)*far*.4,Math.cos(yaw)*far*.4,2.5+far*.09+(i%3))),off=V(Math.random()-.5,Math.random()-.5).multiplyScalar(foe?1.1:3.4),m=shellModel(),time=.45+far/38;scene.add(m);m.scale.setScalar(1.5);
  const at=k=>{if(foe&&alive(foe)&&k<.85)end.copy(foe.p).add(off).setY(foe.p.y+1.1);return start.clone().multiplyScalar((1-k)**2).addScaledVector(bend,2*k*(1-k)).addScaledVector(end,k*k)};
  const s={u,m,bomb:true,shell:true,volley:{target:foe||{p:end},hits:new Map(),power,reach:2.6,armor:42},origin:start,ttl:time,arc:{time,position(k){const p=at(k),b=hit(p.x,p.z,0);m.lookAt(at(Math.min(1.02,k+.03)));billow(p,V(0,0,.3),'dust',.55,.55,.5);billow(p,V(0,0,0),'flame',.5,.12,.9);if(k>.12&&(heightAt(p.x,p.z)>p.y||b&&!b.wire&&b.h+heightAt(b.x,b.z)>p.y))s.ttl=0;return p}}};
  m.position.copy(start);m.lookAt(bend);shots.push(s);report('grenade',u.p,'',.6);if(u.pods.length>1)billow(start,V(-Math.sin(yaw)*4,-Math.cos(yaw)*4,.4),'dust',1,.5,.6)
 }})
}

// ---- The player.
let me=null,state='wait',pickAt=0,lastPick='norther',boost=0,boostAt=0,cockpit=true,beacon=null,lead=-1;
const aimFoe=()=>shop.grip?.target?.foe||null;
// What the missiles will go for: the enemy under the sight, or else the one closest to it.
function lockOn(){
 const g=shop.grip;if(!g||!me?.kind.rack)return null;const near=aimFoe();if(near)return near;let best=null,least=.3;
 for(const v of units){if(!v.enemy||!alive(v)||v.dummy||D(v.p,me.p)>75)continue;const off=Math.abs(wrap(Math.atan2(v.p.x-me.p.x,v.p.z-me.p.z)-g.yaw));if(off<least&&sightline(sight(me),sight(v),0)){least=off;best=v}}return best
}
function special(){
 if(!me||me.dummy||!alive(me)||paused||ended)return;const k=me.kind,name=k.special,left=(me.loaded||0)-clock;if(left>0)return sound(180,.03,.07);
 if(name==='Missiles'){const g=shop.grip,t=lockOn();volley(me,t,g.target?.p||me.p.clone().addScaledVector(new T.Vector3(Math.sin(g.yaw),0,Math.cos(g.yaw)),30))}
 else if(name==='Charge'){me.chargeAt=0;me.focus=aimFoe()||lockFor(24);shop.charge(me);if(me.charge&&!me.charge.target)me.charge.yaw=shop.grip.yaw;me.loaded=clock+reloads.Charge}
 else if(name==='Rocket'){me.focus=aimFoe()||lockFor(30);if(!shop.rocketOff(me))return say('The rocket needs a target within 30 m.');me.loaded=clock+reloads.Rocket}
}
// The enemy nearest to the line of aim.
function lockFor(r){const g=shop.grip;return units.filter(v=>v.enemy&&alive(v)&&!v.dummy&&D(v.p,me.p)<r&&Math.abs(wrap(Math.atan2(v.p.x-me.p.x,v.p.z-me.p.z)-g.yaw))<.6).sort((a,b)=>D(a.p,me.p)-D(b.p,me.p))[0]||null}
function dash(){if(!me||me.dummy||boostAt>clock)return;boostAt=clock+4;boost=clock+.55;report('gate',me.p,'',.8)}
const mates=()=>units.filter(u=>!u.enemy&&u!==me&&u.key&&alive(u));
const crew=()=>lead<0?mates():mates().filter(u=>u.slotId===lead);
const ORDERS={follow:'Follow me',attack:'Attack',go:'Move there',hold:'Hold',free:'Free'};
function command(type){
 const list=crew(),g=shop.grip;if(!list.length)return say('Nobody is down here to hear that.');
 const foe=type==='attack'&&(aimFoe()||lockFor(90)),spot=g?.target?.p.clone();if(type==='attack'&&!foe)type='go';
 for(const u of list){u.order=type==='attack'?{type,foe}:type==='go'?{type,p:spot}:type==='hold'?{type,p:u.p.clone()}:{type};u.goal=null;u.path=[];u.thinkAt=0}
 say((lead<0?'All units':list[0].kind.id)+': '+(type==='attack'?'attack the '+foe.kind.id:ORDERS[type].toLowerCase())+'.');sound(620,.03,.08)
}
function setBeacon(){const g=shop.grip;if(!g?.target)return;const p=open(g.target.p);if(D(p,homeOf(true))<34)return say('Too close to the SSF base for a drop.');if(!sightline(sight(me),p,0)&&D(p,me.p)>12)return say('You have to see the drop zone.');beacon=p;say('Drop beacon set. The next machines come down there.');sound(740,.03,.12)}
// Keys while driving. The walking keys go on to the driving code.
function steerKey(k,e){
 if(k===' '){e.preventDefault();dash();return true}
 const act={1:()=>command('follow'),2:()=>command('attack'),3:()=>command('hold'),4:()=>command('free'),5:setBeacon,v:()=>{if(seated){cockpit=!cockpit;seat()}}}[k];
 if(act){if(!e.repeat)act();return true}
 if(k==='tab'){e.preventDefault();const ids=[-1,...mates().map(u=>u.slotId)];lead=ids[(ids.indexOf(lead)+1)%ids.length];sound(520,.03,.06);return true}
}
// The Norther has a real cab to sit in. Everything else looks out from its bow.
function seat(){
 const g=shop.grip;if(!g||!seated)return;const u=me;
 g.seat=!cockpit?null:()=>{if(u.key==='norther'){u.mech.torso.updateWorldMatrix(true,false);return u.mech.torso.localToWorld(new T.Vector3(0,1.3,.1))}const y=g.yaw,up=(u.altitude||0)+(u.kind.tall||1.6)*1.45,eye=k=>u.p.clone().add(V(Math.sin(y)*k,Math.cos(y)*k,up));
  // Nose against a wall, the eye stays on this side of it.
  let k=1.5;while(k>.3&&hit(eye(k).x,eye(k).z,.35))k-=.15;return eye(k)}
}
// A walking mech rolls and twists far more than anybody could sit through. In the cab only a third of it is left,
// and the cab keeps to the line of sight. The guns still take their time.
const level=new T.Quaternion(),sway=new T.Quaternion(),base=new T.Quaternion();
function steady(u){
 const t=u.mech.torso;t.updateWorldMatrix(true,false);t.getWorldQuaternion(sway);t.parent.getWorldQuaternion(base);level.setFromAxisAngle(Y,shop.grip.yaw).slerp(sway,.18);t.quaternion.copy(base.invert().multiply(level))
}
function board(u){
 me=u;u.hp=u.max=Math.round(u.kind.hp*handicap);lead=-1;if(!shop.hold(u,seated?'shoulder':'twin',true))return;
 const walk=u.byHand;u.byHand=dt=>{const g=shop.grip;u.boost=boost>clock?2.5:1;if(!u.charge)return walk(dt);const held=g.held;g.held={};u.drift?.set(0,0,0);walk(dt);g.held=held};
 if(seated){shop.grip.pitch=-.55;seat()}else{zoom=32;wheelGoal=null}
 refresh()
}

// ---- Choosing a machine, at the start and after every loss.
const panel=document.createElement('div');panel.className='panel';panel.id='mechPick';panel.hidden=true;document.body.append(panel);
let faces=null;
// Before the game's own number keys, which pick squads.
window.addEventListener?.('keydown',e=>{if(state==='pick'&&!paused&&!e.repeat&&picks[+e.key-1]){e.stopImmediatePropagation();choose(picks[+e.key-1])}},true);
function offer(){
 state='pick';panel.hidden=false;panel.innerHTML='';const h=document.createElement('h2'),p=document.createElement('p'),row=document.createElement('div');row.className='rides';
 h.textContent=me?'Your machine is gone':'Choose your machine';
 p.textContent=me?'Pick the next one. It comes down from orbit'+(beacon?' on your beacon.':' at your base.'):(seated?'You fight from the seat.':'You fight from above, one stick to walk and one to aim.')+' Take points A, B and C and break the SSF before they break you.';
 picks.forEach((key,i)=>{const k=RIDES[key],b=document.createElement('button'),art=faces?.get(key);b.innerHTML='<b>'+(i+1)+'  '+k.id+'</b><span>'+k.note+'</span><em>Right-click: '+k.special+'</em>';if(art)b.prepend(art);if(key===lastPick)b.className='active';b.onclick=()=>choose(key);row.append(b)});
 const keys=document.createElement('p');keys.textContent='WASD walk · Mouse aims · Left button fires · Right button special · Space dash · 1 follow · 2 attack or go there · 3 hold · 4 free · 5 drop beacon · Tab one wingman or all'+(seated?' · V cockpit or outside':'');
 panel.append(h,p,row,keys)
}
function choose(key){
 if(state!=='pick'||paused||ended)return;lastPick=key;state='fight';panel.hidden=true;
 if(!me)muster();
 const u=drop(key,false,beacon||homeOf(false));board(u)
}
// Everybody comes down together at the start. The player takes the place of the squad's own Norther.
let slotId=0;
function muster(){
 for(const enemy of [false,true])SQUAD.forEach((key,i)=>{if(!enemy&&!i)return;const h=homeOf(enemy),s=enemy?-1:1,u=drop(key,enemy,V(h.x+s*(6*(i%3)+2),h.z-s*(7*(i>>1)-4)));u.slotId=enemy?-1:++slotId;u.drop.t=-.12*i})
}

// ---- The battle: three points, and a reserve that runs down with losses and with every point the other side holds.
const reserve=[100,100],COST=3;
let sent=0,downed=0;
function points(dt){
 for(const z of ZONES){
  let n=0;for(const u of units)if(u.key&&alive(u)&&!u.dummy&&D(u.p,z)<z.r)n+=u.enemy?-1:1;
  z.push=clamp(n,-2,2);if(z.push){z.t=clamp(z.t+z.push*dt/9,-1,1);const was=z.owner;z.owner=z.t>=1?1:z.t<=-1?2:z.owner===1&&z.t<=0||z.owner===2&&z.t>=0?0:z.owner;
   if(was!==z.owner){if(z.owner){say('Point '+z.name+(z.owner===1?' is ours.':' has fallen to the SSF.'));report('gate',groundV(z.x,z.z),'',.9)}const c=z.owner===1?0xff6a2c:z.owner===2?0x4aa8ff:0xffe2a0;z.ring.material.color.setHex(c);z.beam.material.color.setHex(c)}}
 }
 const gap=ZONES.filter(z=>z.owner===1).length-ZONES.filter(z=>z.owner===2).length;if(gap)reserve[gap>0?1:0]-=Math.abs(gap)*dt*.08;
 // Standing on a point of your own, out of the shooting, patches a machine up.
 for(const u of units)if(u.key&&alive(u)&&!u.dummy&&u.hp<u.max){if(u.hp<(u.lastHp??u.hp))u.hurtAt=clock;const home=D(u.p,homeOf(u.enemy))<20||ZONES.some(z=>z.owner===(u.enemy?2:1)&&D(u.p,z)<z.r+3);u.mended=clock-(u.hurtAt||0)>4&&home;if(u.mended)u.hp=Math.min(u.max,u.hp+u.max*.025*dt);u.lastHp=u.hp}
 if(reserve[1]<=0)end(true);else if(reserve[0]<=0)end(false)
}
function end(won){state='over';shop.release();camera();panel.hidden=true;(won?fieldWin:fieldLoss)(won?'The SSF line is broken':'The line is lost')}
// Whoever was lost comes back with the next wave, so a side returns as a group and not one by one. A side
// that is well behind doesn't wait for the wave.
const waiting=[],WAVE=16;
function fallen(){
 for(const u of [...units]){
  if(!u.key||u.hp>0){continue}
  if(!u.lostAt){
   u.lostAt=clock;if(u.enemy)downed++;reserve[+u.enemy]-=COST;if(u.drop){scene.remove(u.drop.pod);drops.splice(drops.indexOf(u),1);u.drop=null}
   // The pilot goes down with it, or the field would fill up with men on foot.
   const e=u.driver;if(e){u.driver=null;e.root.visible=false;scene.remove(e.root,e.circle);const i=units.indexOf(e);if(i>=0)units.splice(i,1)}
   say((u===me?'You lost your ':u.enemy?'SSF ':'We lost a ')+u.kind.id+(u.enemy?' destroyed.':'.'));
   if(u===me){shop.release();pickAt=clock+3;state='down'}else waiting.push({key:u.key,enemy:u.enemy,slotId:u.slotId,at:reserve[+u.enemy]<reserve[+!u.enemy]-15?clock+6:(Math.floor((clock+6)/WAVE)+1)*WAVE})
  }else if(clock-u.lostAt>24&&u!==me)shop.clearTarget(u)
 }
 if(state==='down'&&clock>pickAt){offer()}
 // One a frame: building a machine takes a while.
 for(let i=waiting.length-1;i>=0;i--){const w=waiting[i];if(clock<w.at)continue;waiting.splice(i,1);const u=drop(w.key,w.enemy,w.enemy?homeOf(true):beacon||homeOf(false));u.slotId=w.slotId;sent++;break}
}

// ---- What a machine does by itself. The same for both sides, except that ours listens.
const free=(p,u)=>open(p,1.9,u);
function go(u,p,near=3){
 if(D(u.p,p)<near){u.goal=null;if(!u.path.length)return;u.path=[];return}
 if(u.goal&&D(u.goal,p)<4&&u.path.length)return;
 const q=free(p,u);u.goal=V(p.x,p.z);u.path=route(u.p,q,girth(u))
}
function target(u){
 const own=u.enemy?2:1,crowd=z=>units.filter(v=>v!==u&&v.key&&alive(v)&&v.enemy===u.enemy&&v.zone===z).length;
 return [...ZONES].sort((a,b)=>score(a)-score(b))[0];
 // A quiet point of our own needs one guard. Anything else is best taken by two or three together.
 function score(z){const n=crowd(z);return D(u.p,z)-(u.zone===z?12:0)+(z.owner!==own?Math.max(0,n-2)*30-Math.min(n,2)*12:z.push*(own===1?1:-1)<0?n*10:60+n*40)}
}
function think(u){
 const foe=u.aware&&alive(u.aware)&&!u.aware.dummy?u.aware:null,far=foe?D(foe.p,u.p):99,o=u.order,r=unitRange(u),hurt=u.hp<u.max*.32;
 if(u.charge)return;
 if(foe&&u.kind.charge&&far<19&&far>4&&!(u.chargeAt>clock)&&clear(u.p,foe.p,1)&&Math.random()<.5){u.focus=foe;shop.charge(u);return}
 if(foe&&u.kind.rack&&u.loaded<clock&&far<46&&Math.random()<.6)volley(u,foe);
 if(foe&&u.kind.rocket&&!(u.rocketAt>clock)&&far<30){u.focus=foe;shop.rocketOff(u)}
 // Not moved for a while on the way somewhere: try another way round.
 if(u.path.length&&u.spot&&D(u.spot,u.p)<.6){if(clock-u.spotAt>2.5){u.spotAt=clock;u.goal=null;const a=Math.random()*2*PI;u.path=route(u.p,free(V(u.p.x+9*Math.sin(a),u.p.z+9*Math.cos(a)),u),girth(u));return}}else{u.spot=u.p.clone();u.spotAt=clock}
 if(o.type==='hold')return go(u,o.p,2.5);
 if(o.type==='follow'&&me&&alive(me)){const list=mates().filter(v=>v.order.type==='follow'),i=list.indexOf(u),a=me.root.rotation.y+PI+(i-(list.length-1)/2)*.62;return go(u,V(me.p.x+8.5*Math.sin(a),me.p.z+8.5*Math.cos(a)),3.5)}
 if(o.type==='attack'){if(!alive(o.foe)){u.order={type:'free'};u.focus=null}else{u.focus=far<r&&foe===o.foe?o.foe:null;if(D(o.foe.p,u.p)>r*.7||!sightline(sight(u),sight(o.foe),0))return go(u,o.foe.p,6);u.path=[];return}}
 if(o.type==='go'){if(D(u.p,o.p)<4)u.order={type:'hold',p:o.p};return go(u,o.p,3)}
 // Badly hurt: back to ground of our own.
 if(hurt&&!u.mended){const own=u.enemy?2:1,p=[homeOf(u.enemy),...ZONES.filter(z=>z.owner===own)].sort((a,b)=>D(u.p,a)-D(u.p,b))[0];if(D(p,u.p)>6){u.zone=null;return go(u,p,5)}return}
 if(u.mended&&u.hp<u.max*.8&&!foe)return;
 const z=u.zone=target(u);
 if(foe&&far<r*.85){
  // In a fight it keeps moving a little, closes in if its gun is short, and stands on the point if it can.
  if(u.kind.charge&&far>12)return go(u,foe.p,8);
  if(D(u.p,z)>z.r&&far>r*.5)return go(u,z,z.r*.6);
  if(!(u.weaveAt>clock)){u.weaveAt=clock+2+Math.random()*2;const a=Math.atan2(foe.p.x-u.p.x,foe.p.z-u.p.z)+(Math.random()<.5?1:-1)*(1.2+Math.random()*.6);u.goal=null;const p=free(V(u.p.x+8*Math.sin(a),u.p.z+8*Math.cos(a)),u);u.path=route(u.p,p,girth(u))}
  return
 }
 // Everything held: go and look for them.
 if(z.owner===(u.enemy?2:1)&&D(u.p,z)<z.r){const f=units.filter(v=>v.key&&v.enemy!==u.enemy&&alive(v)&&!v.dummy).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];if(f&&D(f.p,u.p)<55)return go(u,f.p,r*.6)}
 const i=u.seat??=Math.random()*6.28;go(u,V(z.x+6*Math.sin(i),z.z+6*Math.cos(i)),3.5)
}
// Machines keep clear of each other, and well clear of the player, or one would stand in the cab's window.
function spread(dt){
 const all=units.filter(u=>u.key&&alive(u)&&!u.dummy);
 // A charge can end right up against a wall, too close to walk away again.
 for(const u of all)if(!u.charge&&hit(u.p.x,u.p.z,girth(u)))for(let i=1;i<200;i++){const r=.12*Math.sqrt(i),x=u.p.x+r*Math.sin(i*2.4),z=u.p.z+r*Math.cos(i*2.4);if(!hit(x,z,girth(u)+.03)){u.p.copy(groundV(x,z));break}}
 for(const u of all)if(u!==me&&!u.charge)for(const v of all){
  const room=v===me?4.6:3.4,d=D(u.p,v.p);if(u===v||d>=room||v.charge)continue;
  const k=Math.min(room-d,dt*(v===me?6:2.5))/(d||1),x=u.p.x+(d?u.p.x-v.p.x:1)*k,z=u.p.z+(u.p.z-v.p.z)*k;
  if(!hit(x,z,girth(u))&&outOfPlay({x,z})<-1.2)u.p.copy(groundV(x,z))
 }
}
let eyesAt=0;const seen=new Set();
function tick(dt){
 lookUp();if(warm){warm.drawn=(warm.drawn||0)+1;if(sky)sky.visible=true;if(warm.drawn===2)batchNext=0;else if(warm.drawn>2){scene.remove(warm);warm=null;batchNext=0}}
 if(state==='wait'||state==='over')return;
 for(let i=later.length-1;i>=0;i--)if(later[i].at<=clock)later.splice(i,1)[0].fn();
 for(const u of [...drops]){lower(u,dt);if(!u.drop)drops.splice(drops.indexOf(u),1)}
 fallen();if(ended)return;
 if(me||state==='fight')points(dt);if(ended)return;
 for(const u of units)if(u.key&&alive(u)&&!u.dummy&&!u.byHand&&!(u.thinkAt>clock)){u.thinkAt=clock+.45+Math.random()*.2;think(u)}
 spread(dt);shop.live(dt);if(me?.mech&&seated&&cockpit&&shop.grip)steady(me);if(me?.driver)me.driver.root.visible=!(seated&&cockpit&&shop.grip)&&!me.drop;
 if(boost>clock&&me)for(let i=0;i<2;i++)billow(me.p.clone().setY(me.p.y+1.2),V((Math.random()-.5)*3,(Math.random()-.5)*3,-1),'jet',.9,.25,.8);
 // An enemy is on the screen and on the map only while somebody on our side can see it.
 if(clock>eyesAt){eyesAt=clock+.35;seen.clear();const ours=units.filter(u=>!u.enemy&&u.key&&alive(u)&&!u.dummy);for(const v of units)if(v.enemy&&v.key&&alive(v)&&!v.dummy&&ours.some(u=>D(u.p,v.p)<90&&sightline(sight(u),sight(v),0)))seen.add(v)}
}

// ---- Instruments, drawn over everything else once a frame.
const ORANGE='#ff8a3c',BLUE='#5ab4ff',PALE='#fff1c8';
function bar(x,y,w,h,k,color){ctx.fillStyle='#15120ecc';ctx.fillRect(x-2,y-2,w+4,h+4);ctx.fillStyle=color;ctx.fillRect(x,y,w*clamp(k,0,1),h)}
function text(s,x,y,size=12,color=PALE,align='center'){ctx.font='bold '+size+'px Segoe UI';ctx.textAlign=align;ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle='#15120ecc';ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y)}
function markers(){
 if(ended||!me&&state!=='fight')return state==='pick'?pins():[];
 const mid=width/2,g=shop.grip;ctx.save();
 // Both reserves, with the three points between them.
 const w=clamp($('top').offsetLeft-mid-76,60,170);bar(mid-62-w,20,w,12,1,'#4b3a2a');ctx.fillStyle=ORANGE;const a=w*clamp(reserve[0]/100,0,1);ctx.fillRect(mid-62-a,20,a,12);bar(mid+62,20,w,12,reserve[1]/100,BLUE);
 text('TEXANS '+Math.max(0,Math.ceil(reserve[0])),mid-62,48,12,ORANGE,'right');text('SSF '+Math.max(0,Math.ceil(reserve[1])),mid+62,48,12,BLUE,'left');
 ZONES.forEach((z,i)=>{const x=mid+(i-1)*36;ctx.beginPath();ctx.arc(x,27,13,0,7);ctx.fillStyle='#15120ecc';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=z.owner===1?ORANGE:z.owner===2?BLUE:'#cbbd97';ctx.stroke();if(z.t&&Math.abs(z.t)<1){ctx.beginPath();ctx.arc(x,27,13,-PI/2,-PI/2+2*PI*Math.abs(z.t));ctx.strokeStyle=z.t>0?ORANGE:BLUE;ctx.lineWidth=5;ctx.stroke()}text(z.name,x,32,14)});
 if(g&&me){
  if(seated){
   // The compass: points, the beacon and the squad, by bearing.
   const y=74,span=clamp($('top').offsetLeft-mid-10,120,260);ctx.fillStyle='#15120e99';ctx.fillRect(mid-span,y-13,span*2,20);ctx.fillStyle=PALE;ctx.fillRect(mid-1,y+4,2,7);
   const put=(p,label,color)=>{const off=wrap(Math.atan2(p.x-me.p.x,p.z-me.p.z)-g.yaw);if(Math.abs(off)<1.35)text(label,mid-off/1.35*span,y+2,label.length>2?10:13,color)};
   for(const v of mates())put(v.p,'•',ORANGE);for(const v of seen)put(v.p,'•',BLUE);if(beacon)put(beacon,'▼',PALE);for(const z of ZONES)put(z,z.name+' '+Math.round(D(me.p,z)),z.owner===1?ORANGE:z.owner===2?BLUE:PALE)
  }
  const y=height-122,left=(me.loaded||0)-clock,wait=reloads[me.kind.special];
  bar(mid-130,y,260,11,me.hp/me.max,me.hp<me.max*.3?'#ff4a32':me.mended?'#8dff9e':ORANGE);text(me.kind.id+'  '+Math.max(0,Math.ceil(me.hp)),mid,y-7,13);
  bar(mid-130,y+17,150,6,1-left/wait,left>0?'#8f8468':'#ffe08a');text(me.kind.special+(left>0?' '+Math.ceil(left):' ready'),mid-130,y+37,11,PALE,'left');
  bar(mid+34,y+17,96,6,1-(boostAt-clock)/4,boostAt>clock?'#8f8468':'#9fe4ff');text(boostAt>clock?'Dash':'Dash ready',mid+34,y+37,11,PALE,'left');
  if(me.drop)text('ORBITAL DROP  '+Math.round(me.altitude)+' m',mid,height*.3,22);
  const t=lockOn(),f=aimFoe();if(t){const [x,q]=at(t.p,1.4),s=clamp(900/Math.max(8,D(t.p,cam.position)),16,46)*(seated?1:.8);ctx.strokeStyle=left>0?'#c9b27a':'#ff5a3c';ctx.lineWidth=2;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.beginPath();ctx.moveTo(x+i*s,q+j*s*.5);ctx.lineTo(x+i*s,q+j*s);ctx.lineTo(x+i*s*.5,q+j*s);ctx.stroke()}}
  if(f)text(f.kind.id+'  '+Math.round(D(f.p,me.p))+' m',seated?mid:pointer?.x??mid,(seated?height/2:pointer?.y??height/2)+44,12,BLUE);
  // The squad, and what each was told.
  const list=[...mates()].sort((a,b)=>a.slotId-b.slotId),x=width-206;text(lead<0?'ALL UNITS  (Tab)':'ONE UNIT  (Tab)',x,height-26-list.length*25,11,PALE,'left');
  list.forEach((u,i)=>{const q=height-18-(list.length-1-i)*25,on=lead<0||lead===u.slotId;ctx.globalAlpha=on?1:.5;bar(x,q-3,190,4,u.hp/u.max,u.hp<u.max*.32?'#ff4a32':ORANGE);text((lead===u.slotId?'▸ ':'')+u.kind.id,x,q-7,12,PALE,'left');text(u.dummy?'Dropping':u.charge?'Charging':ORDERS[u.order.type],x+190,q-7,11,'#d8c89c','right');ctx.globalAlpha=1})
 }else if(state==='down')text('Your machine is gone',mid,height*.4,24);
 ctx.restore();return pins()
}
function pins(){
 const list=[...ZONES.map(z=>[z.x,z.z,'Point '+z.name,z.owner===1?ORANGE:z.owner===2?BLUE:'#ffe2a0']),...(beacon?[[beacon.x,beacon.z,'Drop beacon','#fff1c8']]:[])];
 if(!shop.grip||!seated)return list;
 // From the seat the compass has them. Only what is ahead is also marked where it stands.
 return list.filter(([x,z])=>Math.abs(wrap(Math.atan2(x-me.p.x,z-me.p.z)-shop.grip.yaw))<.6&&Math.hypot(x-me.p.x,z-me.p.z)>16)
}
function begin(){
 document.body.classList.add('mech');
 if(typeof Image!=='undefined')try{faces=photograph(picks.map(key=>{const u=make(key,0,0,false);for(const v of [u,u.driver])if(v){const i=units.indexOf(v);if(i>=0)units.splice(i,1);scene.remove(v.root,v.circle)}u.root.position.set(0,0,0);u.root.rotation.y=.55;return {key,root:u.root,from:new T.Vector3(0,8,key==='tinstar'?18:15.5),at:new T.Vector3(0,key==='tinstar'?2.5:2,0)}}))}catch(e){console.warn('No pictures of the machines',e)}
 rehearse();offer()
}
// Everything the battle will show is drawn once behind the loading screen, or the first drop and the first wreck would each stop the picture.
let warm=null;
function rehearse(){
 if(typeof Image==='undefined')return;
 const n=units.length;warm=new T.Group();
 // Twice each, because two of a kind are drawn another way than one alone. The first frame draws each alone, the second all together (tick).
 for(let i=0;i<2;i++){for(const key of picks)for(const enemy of [false,true])make(key,0,0,enemy);make('tank',0,0,true);for(const key of ['norther','tank']){const u=make(key,0,0,true);dressWreck(u);fogObject(u.model)}units.push({root:podded()},{root:shellModel()})}
 for(const u of units.splice(n)){if(u.circle)scene.remove(u.circle);warm.add(u.root)}
 warm.position.copy(focus);warm.traverse(m=>{m.frustumCulled=false});scene.add(warm);batchNext=Infinity
}
const routes=[routeLine([[-84,84],[-62,58],[-36,26],[-10,4],[10,-4],[36,-26],[62,-58],[84,-84]],6,'gravel'),routeLine([[-84,84],[-88,40],[-70,-10],[-54,-50],[-20,-46],[10,-34],[40,-50],[84,-84]],5,'gravel'),routeLine([[84,-84],[88,-40],[70,10],[54,50],[20,46],[-10,34],[-40,50],[-84,84]],5,'gravel')];
return {title:seated?'Mech Battle: Cockpit':'Mech Battle: Twin Stick',series:'TEST MAP',ground:0xb98a58,region:'desert',routes,tree:['mesquite'],stone:0xa9693f,rise:7,hills:true,noParking:true,noOutline:seated,downed:()=>downed,sight:1.6,height:groundAt,
 brief:'You drive one machine and lead five more. Hold points A, B and C. Every loss costs a side '+COST+' of its reserve, and holding fewer points drains it. The first side to run out loses.',
 howto:'WASD walks, the mouse aims, the left button fires and the right one uses the special. Space dashes. 1 follow me, 2 attack what I aim at or go there, 3 hold, 4 free, 5 drop beacon. Tab picks one wingman or all.'+(seated?' V switches between cockpit and outside.':''),
 soil(){for(const [x,z,r,h] of HILLS){const g=dc.createRadialGradient(x,z,0,x,z,r*1.3);g.addColorStop(0,'#ffe0a84a');g.addColorStop(.55,'#8a5a2c30');g.addColorStop(1,'#8a5a2c00');dc.fillStyle=g;dc.beginPath();dc.arc(x,z,r*1.3,0,7);dc.fill()}},
 paved:(x,z)=>ZONES.some(p=>D(p,{x,z})<p.r+1),
 build,deploy(){ridge.hero={p:V(0,0),hp:1,max:1,defeatAt:Infinity};phase=1;angle=goalAngle=0;if(seated)openSky()},open:begin,
 tick,markers,taken:()=>Array.from({length:7},(_,i)=>[width-106,height-20-26*i,200]),steerKey,special,unseen:u=>u.dummy&&u.key||u.enemy&&u.key&&!seen.has(u)||u===me&&seated||u.role==='pilot',
 driving:'Space dash   |   1 follow  2 attack  3 hold  4 free  5 beacon   |   Tab wingman'+(seated?'   |   V outside view':''),
 goal:()=>'Hold the points and break the SSF reserve.',actions(){},
 objectives:()=>({main:[['Break the SSF force',reserve[1]<=0]],optional:[['Hold all three points at once',ZONES.every(z=>z.owner===1)]]}),
 test:{RIDES,ZONES,reserve,choose,think,command,make,drop,drops,waiting,volley,HILLS,get me(){return me},get beacon(){return beacon},get state(){return state},get sent(){return sent},dash,special,seen}}
}
