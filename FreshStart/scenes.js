'use strict';
// Short scenes that show a new kind of soldier at work on the mission where he first appears.
// The camera goes to him, a real fight plays out, and the view and the controls come back.
// To drop one, set it to false here. scenes=0 in a mission address turns them all off.
const unitScenes={gunner:true,scout:true,bazooka:true};
const sceneOn=role=>unitScenes[role]&&!layout&&!tutorial&&options.get('scenes')!=='0';

// Only the cast moves and shoots, with the normal rig and live rounds. Everyone else holds
// still and the player's orders are stopped. Space or a tap skips to the end.
//  aim(u,t)   what a cast member shoots at, or null. Left out, the nearest foe in range.
//  view(t)    where the camera looks: {p,size}, and the way it faces with yaw
//  limit      seconds before any foe still standing is finished off
//  hold       with no foes in it, how long the scene runs. talk shows speech bubbles
function stage({cast,aim,view,limit=9,hold=0,talk=false,done}){
 const home={p:focus.clone(),size:wheelGoal??zoom,yaw:angle},dice=seed,foes=cast.filter(u=>u.enemy);
 if(grenading||thrower?.toss?.approach)cancelThrow();
 drag=null;viewMove=viewBack=wheelGoal=null;running=[];
 for(const u of team())if(!u.climb&&!cast.includes(u)){
  takeControl(u);u.path=[];u.focus=null;if(u.slot&&D(u.slot.p,u.p)>.29)u.slot=null
 }
 for(const u of cast){u.actor=true;u.root.visible=true;u.sure=!u.enemy&&u.role!=='gunner'}
 document.body.classList.add('staged');document.body.classList.toggle('spoken',talk);
 let t=0,quiet=0;
 const near=u=>cast.filter(v=>v.enemy!==u.enemy&&alive(v)&&D(u.p,v.p)<unitRange(u)&&sightline(sight(u),sight(v),0)).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
 function act(u,dt){
  if(u.hp<=0){if(!u.tank&&!u.settled)fall(u,dt);return}
  const foe=aim?aim(u,t):near(u),at=foe||u.path[0];
  u.cd-=dt;if(!u.tank)checkReload(u,foe);
  const yaw=at?Math.atan2(at.p?at.p.x-u.p.x:at.x-u.p.x,at.p?at.p.z-u.p.z:at.z-u.p.z)-(u.tank?0:.59):u.root.rotation.y;
  const travel=moveUnit(u,u.tank?u.root.rotation.y:yaw,dt);
  if(u.tank)tankPose(u,foe,dt,travel);else pose(u,acquire(u,foe,u.moving,dt),u.moving,dt)
 }
 insert=time=>{
  const skip=time===Infinity,steps=skip?0:Math.max(1,Math.ceil(time*60));
  for(let i=0;i<steps;i++){
   const dt=time/steps;
   clock+=dt;t+=dt;
   for(const u of cast)act(u,dt);
   operation?.life?.(dt);carryOn(dt);worldLife(dt,true);
   if(t>limit)for(const u of foes)if(alive(u))damage(u,9999,cast.find(v=>!v.enemy).p);
   if(t>=hold&&!foes.some(alive))quiet+=dt
  }
  // Out in .9 s, a moment on the result, and back in .8.
  const look=view(t),k=skip?0:smooth(t/.9)*(1-smooth((quiet-1.1)/.8));
  focus.lerpVectors(home.p,look.p,k);zoom=home.size+(look.size-home.size)*k;if(look.yaw!==undefined)angle=goalAngle=home.yaw+wrap(look.yaw-home.yaw)*k;camera();
  if(!skip&&quiet<1.9)return;
  insert=null;document.body.classList.remove('sceneEnd','staged','spoken');
  for(const u of foes)if(alive(u))damage(u,9999,cast.find(v=>!v.enemy).p);
  for(const u of cast){u.actor=u.sure=false;u.aware=null;if(!u.reload)u.ammo=capacity(u)}
  // The mission's own dice carry on as if nothing had happened.
  seed=dice;done(t);refresh()
 };
 insert.talk=talk
}
// Someone who is only here for the scene. Missions do not count him.
function extra(role,x,z,yaw=0){
 const u=layoutSoldier({type:role,x,z,enemy:true,turn:yaw/(Math.PI/2)});
 // A post keeps him from running for cover when he is nearly done for.
 u.staged=u.post=true;u.defender=false;return u
}
// Ambush. Blue comes down the wash at the dug-in Machine Gunner and he stops them all. Then he joins.
function gunnerScene(mg,done){
 const foes=[[-1.4,-51],[.9,-51.6],[-.4,-53],[1.8,-53.4],[.4,-54.6]].map(([dx,z],i)=>{
  const u=extra('rifle',passX(0,z)+dx*.6,z);
  u.hp=u.max=60;u.path=[-47,-42,-37].map(z=>groundV(passX(0,z)+dx*.6,z));return u
 });
 stage({cast:[mg,...foes],view:()=>({p:V(.6,-39),size:19}),limit:6.5,done})
}
// Last Bus. The Scout lies down and drops a sentry nobody else could reach.
function scoutScene(done){
 const scout=team().find(u=>u.role==='scout'),foe=extra('rifle',2.6,14.6,-Math.PI/2);
 foe.hp=foe.max=50;foe.path=[V(-1,14.6),V(-5,14.6)];
 scout.prone=scout.watch=true;
 stage({cast:[scout,foe],aim:(u,t)=>u===scout&&t>2.4?foe:null,limit:7,
  view:t=>({p:scout.p.clone().lerp(V(0,14.6),smooth((t-1.3)/.9)),size:15}),
  done(t){scout.prone=scout.watch=false;done(t)}})
}
// Fort Switchback. A damaged Blue tank puts one volley past a rifleman's shoulder and into the
// drum behind him. He drops flat. An AT soldier runs up from the barracks, finishes the tank
// and stays with the squad.
function armorScene(done){
 const tank=extra('tank',...armorSpot,Math.atan2(-armorSpot[0],6-armorSpot[1]));
 tank.hp=.3*tank.max;tank.cd=1.3;
 const at=fieldUnit('bazooka',0,12);at.path=route(at.p,V(1.6,9.2));
 const drum=hit(6.7,12,0),miss={ground:true,b:drum,p:V(6.7,12),aimHeight:.6};let puff=0;
 const close=team().filter(u=>u.role==='rifle').sort((a,b)=>a.p.x-b.p.x)[0];
 stage({cast:[at,tank,close],limit:9,view:()=>({p:V(-1,2.4),size:25}),
  aim(u,t){
   if(u===at)return at.path.length||t<3?null:tank;
   if(u===close){if(tank.cd>5&&!(u.hunker>clock)){u.prone=true;u.hunker=clock+1.6}return null}
   if(clock>=puff){puff=clock+.12;billow(localPoint(tank.body,V(.26,-1.65,1.48)),V(.4,.1,2),'soot',2.2,3.2,.85)}
   return miss
  },
  done(t){speak(at,'One rocket left its mark. Train more of us in the barracks!',5);done(t)}})
}
const armorSpot=[-8.5,-7.5]; // Open ground beside the north road, clear of every route.
