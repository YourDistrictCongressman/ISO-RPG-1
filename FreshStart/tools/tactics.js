function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 // These lanes were laid out for the old start: put the first soldier back there and lift out the parked Humvee
 const parked=blocks.find(b=>b.x===-7.6&&b.z===14.7);
 if(parked){blocks.splice(blocks.indexOf(parked),1);for(const list of cells.values())if(list.includes(parked))list.splice(list.indexOf(parked),1);units[0].p.copy(V(-15,17));[[-10,4],[-8.5,3.6],[-7,4]].forEach(([x,z],i)=>units[i+1].p.copy(V(x,z)));for(const v of units)if(v.role==='medic'&&!v.enemy)v.p.copy(V(-11.4,3.5))}
 const u=units[0],e=units.find(v=>v.enemy);
 for(const v of units)v.absorbed=null;
 const tick=n=>{while(n--)update(1/30)};
 const press=key=>onkeydown({key,preventDefault(){}});
 if(process.argv.includes('--automatic')){
  const u=units[0],e=units.find(v=>v.enemy);
  u.p.copy(V(-10,16));oldReach=true;e.p.copy(V(2,16));u.ammo=7;markCombat(u);
  for(const v of units)if(v.enemy&&v!==e)v.lost=true;
  assert(canSee(u,e.p)&&D(u.p,e.p)>unitRange(u),'visible outside range');
  clock+=11;checkReload(u,null);assert(!u.reload,'held off while visible');
  e.p.copy(V(9,16));checkReload(u,null);assert(u.reload?.automatic,'sight cleared');
  e.p.copy(V(2,16));checkReload(u,null);assert(!u.reload&&u.ammo===7,'returning contact');
  e.p.copy(V(9,16));clock+=11;checkReload(u,null);clock+=.45;pose(u,null,false,1/30);
  assert(u.reload.out,'magazine removed');checkReload(u,e);
  assert(u.reload,'committed reload');clock+=2;pose(u,null,false,1/30);
  assert(!u.reload&&u.ammo===capacity(u),'finish committed reload');
  console.log('Sight, partial mag and committed reload passed');return
 }
 const initial=angle;press('q');rotateCamera(.36);assert(Math.abs(angle-initial+Math.PI/4)<.001,'live rotation');rotateCamera(.36);press('e');rotateCamera(.72);
 assert(Math.abs(angle-initial)<.001,'return rotation');
 // Beside a building he only takes cover when told to.
 u.p.copy(V(-15.9,-5.8));select([u]);order(V(-15.9,-7),null,false);tick(45);assert(u.sheltered&&u.slot.full&&!u.kneel,'high cover');
 u.p.copy(V(-10,7.8));tick(45);assert(u.sheltered&&!u.slot.full&&u.kneel===1,'low cover');
 assert(!acquire(u,e,false,0)&&u.reaction===.38,'standing delay');
 acquire(u,null,false,0);assert(!acquire(u,e,true,0)&&u.reaction===.58,'running delay');
 press('o');tick(45);
 const anchor=u.p.clone();
 assert(u.watch&&u.kneel===1&&!u.path.length,'kneel');
 assert(u.muzzle.getWorldPosition(V(0,0)).y>.94,'raised rifle');
 let fired=0,first;
 const original=fire;
 fire=(actor,target,p,dir)=>{
  assert(actor.muzzle.getWorldPosition(V(0,0)).distanceTo(p)<.00001,'muzzle');
  if(actor===u){if(!fired)first=clock;fired++}
  original(actor,target,p,dir)
 };
 for(const v of team())if(v!==u)v.cd=20;
 for(const v of units)if(v.enemy&&v!==e)v.lost=true;
 e.hp=100;e.p.copy(V(-10,-.5));e.cd=20;e.watch=e.actor=true; // A target that stays put.
 const begin=clock;
 tick(1);assert(u.aware===e&&!u.reaction,'instant awareness');
 order(e.p,e,false);tick(60);
 console.log({fired,seconds:first-begin,enemyHP:e.hp});
 assert(first-begin<.25&&fired&&e.hp<100,'shoot over wall');
 assert(u.watch&&u.p.equals(anchor),'hold');
 press('o');assert(!u.watch,'release');
 press('o');order(V(-11,12),null,false);assert(!u.watch&&u.path.length,'move');
 for(const v of units)if(!v.enemy)v.lost=false;
 // The wall is three sandbag sections long, so it has room for three.
 const men=team().slice(0,3);
 select(men);order(V(-10,7.3),null,false);
 assert(new Set(men.map(v=>v.slot)).size===3&&men.every(v=>v.slot?.b.z===7&&v.slot.normal.z===1),'same wall face');
 press('o');tick(15);assert(men.every(v=>v.watch&&!v.path.length),'group stop');
 console.log('Tactics passed')
}