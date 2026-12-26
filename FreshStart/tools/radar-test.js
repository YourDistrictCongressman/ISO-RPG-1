function check(){
 const s=process.argv.includes('--west')?-1:1;
 if(process.argv.includes('--loss')){
  team().find(u=>u.role==='engineer').hp=0;
  update(1/30);
  if(!operation.result?.includes('Engineer lost'))throw Error('Impossible mission still running');
  return
 }
 function move(list,x,z,secs){
  select(list);order(V(x,z),null,false);
  for(let i=0;i<secs*30&&!ended;i++){
   update(1/30);
   for(const u of team())if(u.stationJob&&u.stationJob.elapsed>.5){
    const roof=scene.getObjectByName((u.p.x<0?'LARK':'KITE')+' roof');
    if(roof.children.some(m=>m.material.opacity>.15))throw Error('Roof obscures console')
   }
   if(team().some(u=>u.stationJob&&u.role!=='engineer'))throw Error('Unauthorized radar operator')
  }
  console.log(operation.goal(),Math.round(clock),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).length,operation.markers().map(m=>m[2]).join(' '),ridge.hero.p.toArray().map(Math.round))
 }
 move(team(),10*s,16,12);
 const reclaim=side=>move(team(),...(side<0?[-23,1]:[14,0]),23);
 reclaim(s);
 if(operation.markers().length!==1||operation.markers()[0][0]!==(s>0?-23:14))throw Error('Wrong station reclaimed');
 move(team(),0,10,12);
 reclaim(-s);
 move(team(),0,8,11);
 move(team().filter(u=>u.tank),0,-23,14);
 move(team(),0,-17,14);
 move(team(),0,-32,22);
 if(!ended)move([ridge.hero],0,-32,8);
 if(operation.result!=='Air corridor open')throw Error('Failed transmission')
}
