'use strict';
// ---- The SSF Range map (?mission=ssf), which is temporary: every SSF soldier and vehicle on a pad of its own.
// Nobody shoots until he is hit or called out. Then he fights like any enemy, and a new one takes his pad when he falls.
// It borrows the Tank Test map's empty ground, signs and clean-up from tanktest.js.
const SSF_PADS=[
 ['rifle','Rifleman','Assault rifle'],['gunner','Machine Gunner','Drum-fed machine gun'],['bazooka','Rocket Soldier','Anti-tank launcher'],['medic','Medic','Pistol. Patches up his side'],
 ['scout','Sniper','Long rifle, sees far'],['engineer','Sapper','Drum-fed shotgun'],['officer','Officer','Pistol'],
 ['tank','Battle Tank','Cannon'],['siege','Siege Tank','Slow, one heavy shell'],['carrier','Troop Carrier','Four men ride inside'],['heli','Attack Helicopter','Chin gun and rockets']
].map(([type,name,sub],i)=>i<7?{type,name,sub,x:(i-3)*5,z:-12}:{type,name,sub,x:(i-8.5)*11,z:-24});
function ssfRange(){
const base=makeConceptTanks(),{clearTarget,sign,mendScenery}=base;
// Big Battle leaves these two out of Kid's Mode as well.
const pads=SSF_PADS.filter(p=>!kids||!['carrier','heli'].includes(p.type));
const SQUAD=[['rifle',-6,24],['rifle',-4,25],['gunner',-2,24],['medic',0,26],['scout',2,25],['bazooka',4,24],['engineer',6,25],['tank',-11,26],['tank',11,26]].map(([type,x,z])=>({type,x,z,turn:2}));
const PROPS=[
 ...[-13,-4,5,14].map(x=>({type:'sand',x,z:17,turn:0})),...[-9,0.5,10].map(x=>({type:'sand',x,z:6,turn:0})),
 {type:'lowWall',x:-18,z:11,turn:0},{type:'lowWall',x:19,z:11,turn:0},{type:'wall',x:-24,z:14,turn:0},{type:'wall',x:25,z:14,turn:0},
 {type:'crate',x:-15,z:4,turn:0},{type:'crate',x:16,z:3,turn:1},{type:'sedan',x:-30,z:6,turn:1},{type:'truck',x:31,z:5,turn:1}
];
const squad=SQUAD.map(()=>null);let shown=-1;
function fill(p){
 const u=p.u=fieldUnit(p.type,p.x,p.z,true,0);
 // A target only stands there until he is woken.
 u.rangeBlue=u.post=u.holdFire=true;u.max=u.hp;u.root.visible=true;p.men=[];p.backAt=0;
 if(p.type==='carrier')u.cargo=['rifle','gunner','rifle','bazooka']
}
function wake(p){
 const u=p.u;if(!alive(u)||!u.rangeBlue)return;
 u.rangeBlue=u.post=u.holdFire=false;u.seek=()=>prey(u)?.p
}
const prey=u=>team().sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
// Somebody with nobody in sight goes looking for the nearest Texan.
function hunt(u){
 if(!alive(u)||u.kind?.fly||u.aware||u.path.length||u.patrol||clock<(u.again||0))return;
 u.again=clock+2;const t=prey(u);if(!t)return;
 const a=Math.atan2(u.p.x-t.p.x,u.p.z-t.p.z)+(Math.random()-.5),r=u.tank?7:5;patrolUnit(u,[[t.p.x+r*Math.sin(a),t.p.z+r*Math.cos(a)]],false)
}
function clearPad(p){for(const u of [p.u,...p.men])clearTarget(u)}
function enlist(i){const o=SQUAD[i],u=squad[i]=layoutSoldier(o);u.selected=false;return u}
function tick(dt){
 for(const p of pads){
  const u=p.u;
  if(u.rangeBlue){
   if(u.hp<u.max)wake(p);
   // The game leaves targets alone, and this one has to keep its rotor turning.
   else if(u.kind?.fly)u.kind.fly(u,dt)
  }else if(alive(u)){
   if(u.cargo?.length&&(u.aware||u.hp<u.max)){p.men=unloadCarrier(u);for(const e of p.men)e.aware=u.aware}
   hunt(u)
  }
  p.men.forEach(hunt);
  if(![u,...p.men].some(alive)){p.backAt||=clock+8;if(clock>=p.backAt){clearPad(p);fill(p);refresh()}}
 }
 patrols();
 squad.forEach((u,i)=>{
  if(u.hp>0)return;
  // With everybody down the first man is back at once, or the battle would count as lost.
  u.backAt??=clock+6;if(clock>=u.backAt||!team().length&&u.settled){clearTarget(u);enlist(i);refresh()}
 });
 mendScenery()
}
function look(step){
 shown=(shown+step+pads.length)%pads.length;const p=pads[shown],big=shown>6;
 rangeView(p.u.p.clone().setY(p.u.p.y+(p.type==='heli'?6:.9)),p.type==='heli'?11:big?8:3.2,angle,cameraRise);refresh()
}
function reset(){
 for(const p of pads){clearPad(p);fill(p)}
 squad.forEach((u,i)=>{clearTarget(u);enlist(i)});select([...squad])
}
return Object.assign(base,{pads,squad,wake,reset,look,
 layout:()=>({map:'blank',editing:false,tanks:true,collect:true,ticks:[tick],props:[],defaults:[],name:'SSF Range',items:PROPS,buttons}),
 deploy(){
  for(const p of pads){fill(p);sign({id:p.name,name:'',old:true,sub:p.sub},p.x,p.z+(p.z<-20?4.4:2.2))}
  SQUAD.forEach((_,i)=>enlist(i));select([...squad]);focus.set(0,0,2);zoom=46;goalAngle=angle=0
 },
 brief:()=>'Every SSF soldier and vehicle has a pad to the north. Previous and Next show them up close. They hold their fire until you hit one or press Fight, and then that one comes for you. A new one takes the pad 8 seconds after it falls, and your own losses come back too.'
});
function buttons(button){
 button('&lsaquo; Previous',()=>look(-1));button('Next &rsaquo;',()=>look(1)).title='Shows the SSF soldiers and vehicles up close, one after another';
 const p=pads[shown];if(p)button('Fight '+p.name,()=>{wake(p);refresh()},alive(p.u)&&!p.u.rangeBlue).title='He leaves his pad and attacks your squad';
 button('Fight all',()=>{pads.forEach(wake);refresh()});button('Reset range',reset)
}
}
