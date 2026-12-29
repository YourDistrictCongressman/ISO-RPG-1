function check(){
 // The quiet hangar: hidden from the usual view, opens at the button, one egg.
 if(process.argv.includes('--hangar')){
  const e=operation.penEntry,step=n=>{for(let i=0;i<n;i++)update(1/30)},press=()=>operation.gateAt(...at(e));
  for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root);units.splice(i,1)}
  const u=team().find(v=>!v.tank),roof=scene.getObjectByName('Hangar S-4');
  u.path=route(u.p,V(33,-60.4));if(D(u.path.at(-1),V(33,-60.4))>1)throw Error('No way round to the hangar doors');
  if(press())throw Error('Button works from out of sight');
  u.p.copy(V(33,-60.4));u.path=[];step(5);angle=0;if(press())throw Error('Button works from the south');
  angle=Math.PI;if(!press())throw Error('Button does nothing from the north');
  const inside=V(31.6,-55.4);if(!route(u.p,inside).length||D(route(u.p,inside).at(-1),inside)<.6)throw Error('Closed doors let somebody in');
  operation.toggleGate();step(120);if(!operation.eggFound())throw Error('Saucer not found');
  u.path=route(u.p,inside);step(300);if(D(u.p,inside)>.8)throw Error('Nobody can walk in');
  let see=0;roof.traverse(m=>{if(m.material?.transparent&&m.material.opacity<.2)see++});if(!see)throw Error('Roof stays solid');
  for(const v of team())v.p.copy(V(0,40));step(120);see=0;roof.traverse(m=>{if(m.material?.transparent&&m.material.opacity>.9)see++});if(!see)throw Error('Roof never comes back');
  return console.log('hangar opens, egg found, roof clears and returns')
 }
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
   for(const u of team())if(u.stationJob&&u.stationJob.elapsed>.5&&!u.stationJob.label.startsWith('Transmit')){
    const roof=scene.getObjectByName((u.p.x<0?'LARK':'KITE')+' roof');
    if(roof.children.some(m=>m.material.opacity>.15))throw Error('Roof obscures console')
   }
   if(team().some(u=>u.stationJob&&u.role!=='engineer'))throw Error('Unauthorized radar operator')
  }
  console.log(operation.goal(),Math.round(clock),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).length,operation.markers().map(m=>m[2]).join(' '),ridge.hero.p.toArray().map(Math.round))
 }
 move(team(),12*s,17,15);
 const reclaim=side=>move(team(),...(side<0?[-37,-1]:[23,-7]),30);
 reclaim(s);
 if(operation.markers().length!==1||operation.markers()[0][0]!==(s>0?-37:23))throw Error('Wrong station reclaimed');
 move(team(),0,9,18);
 reclaim(-s);
 move(team(),0,6,16);
 move(team().filter(u=>u.tank),-1,-24,15);
 move(team(),0,-18,14);
 move(team(),-7,-37,24);
 if(!ended)move(team().filter(u=>u.role==='engineer'),-7,-37,14);
 if(operation.result!=='Air corridor open')throw Error('Failed transmission')
}
