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
  let foe=aim?aim(u,t):near(u);if(foe?.hp<=0)foe=null; // Nobody shoots a man who is already down.
  const at=foe||u.path[0];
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
// Already hit before we see him: a limp, and dressings on the bad leg and the arm.
function injure(u,hp){
 u.hp=hp;u.limp=true;u.patrol={}; // He walks, he can't run.
 for(const [bone,next,along,r,long] of [['thigh.L','shin.L',.5,.118,.24],['upper_arm.L','forearm.L',.6,.085,.17]]){
  const to=u.bones[next].position,s=sculpt(8),wrap=new T.Group();
  s.turned(0,0,[[-long/2,r*.9],[-long/4,r*1.04],[0,r],[long/4,r*1.05],[long/2,r*.9]],0xf4eedd);
  s.geo(ball,r*.62,0,0,r,long*.5,r,kids?0x47b7dd:0x8c2320);
  s.mesh(wrap);wrap.position.copy(to).multiplyScalar(along);wrap.quaternion.setFromUnitVectors(Y,to.clone().normalize());
  u.bones[bone].add(wrap)
 }
 fogObject(u.root)
}
// Last Bus. The Scout lies down and finishes a wounded sentry nobody else could reach. His rifle
// takes two hits to drop a fresh Rifleman, so this one has to look hurt before the shot.
function scoutScene(done){
 const scout=team().find(u=>u.role==='scout'),foe=extra('rifle',2.6,14.6,-Math.PI/2);
 injure(foe,50);foe.path=[V(-1.4,14.6)]; // He stops for breath, so the one round is a sure hit.
 scout.prone=scout.watch=true;
 stage({cast:[scout,foe],aim:(u,t)=>u===scout&&t>4.3?foe:null,limit:9,
  // Close enough, and long enough, to see that he is hurt.
  view:t=>{const k=smooth((t-1.3)/.9);return {p:scout.p.clone().lerp(V(-1,14.6),k),size:15-8*k}},
  done(t){scout.prone=scout.watch=false;done(t)}})
}
// Fort Switchback. A damaged Blue tank rolls up with its gun sweeping across the yard while an AT
// soldier yells to get down. The squad runs for cover, and two of them change places ahead of the gun.
// The tank brakes hard, rocks on its springs and fires as it settles. Its one volley goes past the
// squad into the drum behind them, everyone else drops flat, and the AT soldier finishes it.
// He stays with the squad.
function armorScene(done){
 const squad=team(),tank=extra('tank',-10,-17.5,.15),at=fieldUnit('bazooka',-3.4,2.6,false,-2.7);
 const stopAt=V(...armorSpot),way=stopAt.clone().sub(tank.p).setY(0).normalize();
 // The path runs on past the spot, so the tank is still at speed when the driver hits the brakes.
 tank.hp=.3*tank.max;tank.cd=99;tank.path=[stopAt.clone().addScaledVector(way,5)];tank.bearing=-1;tank.lurch=2.2;
 const miss={ground:true,b:hit(6.7,12,0),p:V(6.7,12),aimHeight:.6},sweep={ground:true,p:V(0,0),aimHeight:.6};
 // For the Commander, the Rifleman, the Scout and the other Rifleman: a stroll, then cover, then other cover.
 const moves=[[[-1.6,6.8],[0,5.44]],[[-2.5,4.2],[.4,2.03],[-5.22,5.65]],[[3.2,3],[1.9,2.03],[6.78,3.1]],[[3.8,6.6],[6.78,4.6]]];
 const goes=[.1,1.3,2.5],step=new Map(squad.map(u=>[u,0]));
 function shift(u,t){
  const i=squad.indexOf(u),n=step.get(u),to=moves[i]?.[n];
  if(!to||fired||t<goes[n]+.13*i)return;
  step.set(u,n+1);
  const spot=V(...to),s=n?slots.find(s=>!s.b.destroyed&&D(s.p,spot)<.2&&vacant(u,s)):null;
  if(n&&!s)return;
  u.patrol=n?null:{};u.slot=s;u.path=route(u.p,s?s.p.clone():spot)
 }
 ridge.hero.line=null; // He says it again once the tank is dealt with.
 let puff=0,brake=null,parked=0,fired=0,yelled=false,won=false;
 const cheer=()=>{if(!won){won=true;speak(at,'Enemy armor down!',3)}};
 stage({cast:[at,tank,...squad],limit:12,talk:true,view:()=>({p:V(-2,.6),size:27}),
  aim(u,t){
   if(u===at){
    if(!yelled&&t>1.2){yelled=true;speak(at,'Tank! Get down!',2.6)}
    if(!alive(tank))cheer();
    return fired&&clock>fired+1&&alive(tank)?tank:null
   }
   if(u!==tank){
    shift(u,t);
    // Down as the gun goes off, a beat apart, and up again once the tank is burning.
    const down=fired&&clock>fired+.08*squad.indexOf(u)&&alive(tank);
    u.prone=!!down;u.hunker=down?clock+.1:0;return null
   }
   if(clock>=puff){puff=clock+.12;billow(localPoint(tank.body,V(.26,-1.65,1.48)),V(.4,.1,2),'soot',2.2,3.2,.85)}
   if(tank.path.length){
    const left=stopAt.clone().sub(tank.p).dot(way);
    if(!brake&&left<tank.pace**2/18)brake={t,pace:tank.pace};
    if(brake)tank.pace=brake.pace-9*(t-brake.t);
    if(brake&&tank.pace<=0){tank.path=[];tank.pace=0;tank.spring-=2.2;parked=clock;tank.cd=.5} // The hull rocks back.
    // The gun comes round all the way in and is on the mark as the tank stops.
    const end=Math.atan2(miss.p.x-tank.p.x,miss.p.z-tank.p.z),yaw=-1+(end+1)*smooth(1-(left-.6)/9);
    sweep.p.set(tank.p.x+25*Math.sin(yaw),0,tank.p.z+25*Math.cos(yaw));
    return sweep
   }
   if(!fired&&tank.cd>1)fired=clock;
   return miss
  },
  done(t){for(const u of squad){u.prone=false;u.hunker=0;u.patrol=null;u.path=[];if(u.slot&&D(u.slot.p,u.p)>.29)u.slot=null}cheer();done(t)}})
}
const armorSpot=[-8.5,-7.5]; // Open ground beside the north road, clear of every route.
