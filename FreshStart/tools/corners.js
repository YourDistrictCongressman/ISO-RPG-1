function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tick=n=>{while(n--)update(1/30)};
 const u=units[0],e=units[4];
 for(const v of units)v.absorbed=null;
 const wall=slots.find(s=>s.b.x===-14.4&&s.full).b;
 const low=coverPlan(V(-10,7.5),[u])[0];
 const high=coverPlan(V(-15.9,-7),[u])[0];
 assert(!low.full&&Math.abs(shieldAnchor(low).z-7.235)<.01,'half shield');
 assert(high.full&&!high.out&&Math.abs(shieldAnchor(high).z+7.4)<.01,'full shield at midpoint');
 const edge=slots.find(s=>s.b===wall&&s.out&&s.normal.z===-1);
 assert(coverPlan(edge.p,[u])[0]===edge,'explicit corner');
 const initial=u.root.rotation.y;
 for(let i=0;i<14;i++)face(u,initial+Math.PI,1/30);
 assert(Math.abs(wrap(u.root.rotation.y-initial-Math.PI))<.01,'turn speed');
 for(const s of slots.filter(s=>s.out&&s.b===wall)){
  u.p.copy(s.p);u.slot=s;u.path=[];u.cd=0;u.ammo=15;
  e.p.copy(s.p).addScaledVector(s.normal,-6).addScaledVector(s.out,.6);
  e.hp=100;e.cd=99;e.coverCheck=99;e.path=[];e.watch=true;
  // Inspect the first hit before the faster follow-up shots kill the target.
  for(let n=0;n<60&&e.hp===100;n++)tick(1);
  // The station icebox blocks both peeks down the east wall.
  if(s.p.x > -12 && Math.abs(s.normal.z)>.9){
   assert(!fightingPosition(s,e)&&e.hp===100,'blocked by icebox');
   continue
  }
  assert(u.exposed&&u.aware===e&&e.hp<100,'corner shot');
  assert(!clear(sight(u),V(-14.4,-9.9),0,true),'blocked through building');
  const xy=at(e.p,.95+e.model.position.y*.55);
  assert(orderTargetAt(...xy)===e,'mouse target');
  order(e.p,e,false);assert(!u.path.length&&u.slot===s&&u.focus===e,'focus from cover');
  u.focus=null
 }
 if(kids){
  assert(units.every(v=>!v.model.getObjectByName('Carbine')&&v.carbine.name==='Water blaster'),'toy weapons');
  damage(e,101);tick(72);
  assert(e.settled&&!e.drop&&e.death[0]===189,'nap');
  u.slot=null;u.p.copy(V(-15,17));u.nextSmoke=0;tick(300);
  assert(!u.smoke,'no cigarettes')
 }
 console.log('Passed turn, shield, sightline, attack and corner checks. Kids mode = '+kids)
}