function check(){
 if(team().some(u=>u.tank))throw Error('Unearned armor');
 const east=process.argv.includes('--east');
 let doorOpened=false,turning=false,blocked=false,obstacle;
 const lane=process.argv.includes('--lane');
 const plane=scene.getObjectByName('Courier');
 function march(x,z,t){
  if(!operation.cinematic){select(team().filter(u=>!east||u!==ridge.hero||z===12));order(V(x,z),null,false)}
  for(let i=0;i<t*30&&!ended;i++){
   if(lane&&!obstacle&&operation.markers().some(m=>m[2].startsWith('Launch 99'))){
    obstacle=fieldUnit('tank',0,-5,true);
    obstacle.cd=15
   }
   update(1/30);
   if(plane.getObjectByName('Forward door').rotation.y< -1.5)doorOpened=true;
   if(!turning)turning=team().some(u=>u.stationJob?.elapsed>.15&&!u.carbine.visible);
   if(operation.cinematic){
    const occupied=units.some(u=>alive(u)&&Math.abs(u.p.x)<(u.tank?9:7.8));
    if(occupied&&plane.position.z<8)throw Error('Takeoff before runway clear');
    if(occupied)blocked=true
   }
  }
  if(process.argv.includes('--verbose'))console.log(Math.round(clock),operation.goal(),team().map(u=>u.role+u.hp))
 }
 if(!east){march(-10,2,10);march(-19,-8.75,13);march(-9,-13,9);march(-20,-18.65,15)}
 else{
  select(team());toggleSpread();
  march(8,9,9);
 }
 for(const s of east?[1,-1]:[-1,1]){
  if(east&&s<0){march(17,-4,14);march(7,7,9)}
  march(s*10,0,9);
  for(let i=0;i<3&&operation.markers().some(m=>m[1]===(s<0?-8.75:-10));i++)march(s<0?-19:20,s<0?-8.75:-10,12)
 }
 for(let i=0;i<5&&!ended;i++)march(-3.7,12,10);
 if(units.some(u=>!u.enemy&&u.tank)===east)throw Error('Missing friendly armor reward');
 if(units.some(u=>u!==obstacle&&u.enemy&&u.tank)!==east)throw Error('Radio did not control armor');
 console.log(operation.result,Math.round(clock),team().length,'survivors',east?'armor alerted':'relay seized');
 if(lane&&(!obstacle||!alive(obstacle)||Math.abs(obstacle.p.x)<9))throw Error('Tank still blocking runway');
 if(!turning||!blocked)throw Error('Missing valve work or runway hold');
 if(!doorOpened||!plane.getObjectByName('Courier pilot')||plane.getObjectByName('Forward door').rotation.y!==0)throw Error('Boarding incomplete');
 if(operation.result!=='Courier airborne')throw Error(operation.result||'Grounded')
}
