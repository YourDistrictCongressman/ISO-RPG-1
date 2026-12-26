function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const train=name=>{
  let action;
  operation.actions((label,fn)=>{if(label.includes(name))action=fn;return {}});
  assert(action,name);action()
 };
 const idle=process.argv.includes('--idle'),withdraw=process.argv.includes('--withdraw');
 const deploy=!idle&&!withdraw;
 const hero=ridge.hero,scout=team().find(u=>u.role==='scout');
 const send=(u,x,z)=>{select([u]);order(V(x,z),null,false)};
 if(process.argv.includes('--cache')){
  const start=operation.goal(),spot=hero.p.clone();
  for(let i=0;i<60&&operation.goal()===start;i++){operation.drop(spot);operation.tick(0)}
  assert(operation.goal().includes('7 supplies'),'one supply per drop');
  clock=16;operation.tick(0);clock=39;operation.tick(0);clock=56;assert(operation.markers().filter(m=>m[4]).length===2,'flank alerts');
  return
 }
 if(process.argv.includes('--bazooka')){
  train('Bazooka');
  for(let i=0;i<220;i++)update(1/30);
  assert(team().some(u=>u.role==='bazooka'&&u.ammo===1&&!u.frags),'AT recruit');
  const at=team().find(u=>u.role==='bazooka');
  for(const kneel of [false,true]){
   at.watch=kneel;at.ammo=0;startReload(at);
   const start=clock;
   for(let frame=0;frame<=108;frame++){
    clock=start+frame/30;pose(at,null,false,1/30);
    assert(worldPos(at.muzzle).y>at.p.y+.05,'Muzzle below ground');
    if(frame===54){
     const round=at.mag;
     assert(round.visible&&round.position.z<-.5&&Math.hypot(round.position.x,round.position.y)<.001,'Round behind bore');
     assert(at.muzzle.getWorldDirection(V(0,0)).y<-.5,'Lowered launcher')
    }
    if(frame<108)assert(!at.ammo,'Early reload')
   }
   assert(!at.reload&&at.ammo===1&&!at.mag.visible,'Reload complete at 3.6 seconds')
  }
  console.log('Bazooka trained and reloaded');return
 }
 if(process.argv.includes('--armor')){
  train('Flak');train('Rifle');
  assert(hero.max===210&&hero.hp===210&&!operation.goal().includes('rifle'),'jackets, no overspending');
  for(let i=0;i<485;i++)update(1/30);
  train('Rifle');
  for(let i=0;i<128;i++)update(1/30);
  assert(team().some(u=>u.role==='rifle'&&u.max===130&&u.seed>20),'trained armor');
  console.log('Barracks supply gate and new recruit flak jackets passed');return
 }
 if(withdraw){
  select(team());order(V(18,20),null,false)
 }
 if(deploy){
  train('Gunner');train('Rifle');send(scout,9,-2)
 }

 for(let t=0;t<160&&!ended;t++){
  if(deploy){
   if(t===113){select(team());order(V(0,6),null,false)}
   if(t===8){
    assert(operation.markers().filter(m=>m[2]==='+3 SUPPLIES').length===1,'Quartermaster cache');
    send(scout,4.6,6)
   }
   if(t===9)train('Medic');
   if(t===18)train('Rifle');
   if(t===40)train('Rifle');
   if(t===64)train('Rifle')
  }
  if(deploy&&t%5===0){
   const fighters=team().filter(u=>u!==hero&&u.role!=='medic');
   for(const [i,u] of fighters.entries()){
    const [x,z]=[[-1,2.2],[1,2.2],[-5,5],[5,5],[5,7],[-5,7],[3.1,4],[-3.1,4]][i%8];
    if(D(u.p,V(x,z))>2.4&&!u.aware&&!u.path.length)send(u,x,z)
   }
   if(hero.hp<100)useCigar()
  }
  for(let j=0;j<30&&!ended;j++)update(1/30);
  if(process.argv.includes("--verbose")&&t%5===4)console.log(t+1,operation.goal(),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).map(u=>u.role[0]+Math.round(u.p.x)+','+Math.round(u.p.z)).join(' '));
 }
 if(deploy){
  assert(units.filter(u=>u.enemy).length===33,'four waves');
  assert(team().length>0&&operation.result==='Convoy through the pass','Convoy extraction '+operation.result)
 }else assert(operation.result==='Commander lost'||operation.result==='Uplink captured','Blue victory');
 console.log(operation.result,Math.round(clock)+'s',team().length+' survivors');
}
